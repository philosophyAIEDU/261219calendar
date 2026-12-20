import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { ExternalLink, Film, Hourglass, Lightbulb, Plus } from 'lucide-react';
import type { Video, VideoStatus } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { Button } from '../../components/Button';
import { newId } from '../../utils/id';
import { formatKo, todayStr } from '../../utils/date';
import { ChannelCompass } from './ChannelCompass';
import { YearPlan } from './YearPlan';
import { VideoCard } from './VideoCard';
import { VideoForm } from './VideoForm';
import { getVideoFlags, monthlyCounts, VIDEO_STATUSES, videoDate } from './videoStats';

const BOARD = VIDEO_STATUSES.filter((s) => s.id !== 'uploaded');

const byTarget = (a: Video, b: Video) =>
  (a.targetDate ?? '9999').localeCompare(b.targetDate ?? '9999') || a.createdAt.localeCompare(b.createdAt);

/**
 * 영상 보기: 채널 방향(나침반) → 연간 계획 → 제작 보드(아이디어~편집) → 올린 영상 기록.
 * 방향을 맨 위에 둬서 영상을 고를 때마다 눈에 들어오게 한다.
 */
export function VideosView() {
  const { data, dispatch } = usePlanner();
  const ui = useUi();
  const today = todayStr();
  const [year, setYear] = useState(Number(ui.cursor.slice(0, 4)));
  const [month, setMonth] = useState<number | null>(null);
  const [form, setForm] = useState<{ mode: 'new'; status: VideoStatus } | { mode: 'edit'; video: Video } | null>(null);
  const [quick, setQuick] = useState('');
  const principles = data.channel.principles;

  const months = useMemo(() => monthlyCounts(data.videos, year), [data.videos, year]);
  const inFilter = (v: Video) => {
    if (month === null) return true;
    const d = videoDate(v);
    return !!d && d.startsWith(`${year}-${String(month).padStart(2, '0')}`);
  };
  const uploadedThisYear = useMemo(
    () => data.videos.filter((v) => v.status === 'uploaded' && v.uploadedAt?.startsWith(`${year}-`)),
    [data.videos, year],
  );
  const archive = uploadedThisYear.filter(inFilter).sort((a, b) => (b.uploadedAt ?? '').localeCompare(a.uploadedAt ?? ''));
  const seriesOptions = useMemo(() => [...new Set(data.videos.map((v) => v.series).filter((s): s is string => !!s))].sort(), [data.videos]);
  const stalled = data.videos.filter((v) => getVideoFlags(v, today).stalled || getVideoFlags(v, today).overdue);
  const nextUpload = data.videos
    .filter((v) => v.status !== 'uploaded' && v.status !== 'idea' && v.targetDate && v.targetDate >= today)
    .sort(byTarget)[0];

  const move = (v: Video, dir: -1 | 1) => {
    const idx = VIDEO_STATUSES.findIndex((s) => s.id === v.status);
    const target = VIDEO_STATUSES[idx + dir];
    if (!target) return;
    dispatch({ type: 'SET_VIDEO_STATUS', id: v.id, status: target.id, today });
    if (target.id === 'uploaded') {
      const count = data.videos.filter((x) => x.status === 'uploaded' && x.uploadedAt?.startsWith(today.slice(0, 5))).length + 1;
      ui.toast(`🎉 업로드 완료! 올해 ${count}번째 영상이에요.`, {
        actionLabel: '되돌리기',
        onAction: () => dispatch({ type: 'UPSERT_VIDEO', video: v }),
      });
    }
  };

  const quickAdd = (e: FormEvent) => {
    e.preventDefault();
    const title = quick.trim();
    if (!title) return;
    const now = new Date().toISOString();
    dispatch({ type: 'UPSERT_VIDEO', video: { id: newId('vid'), title, status: 'idea', statusSince: today, checks: [], createdAt: now, updatedAt: now } });
    setQuick('');
  };

  const remove = async (v: Video) => {
    const ok = await ui.confirm('영상 삭제', `‘${v.title}’을(를) 삭제할까요?`, [
      { value: 'delete' as const, label: '삭제', variant: 'danger' },
    ]);
    if (ok !== 'delete') return;
    dispatch({ type: 'DELETE_VIDEO', id: v.id });
    setForm(null);
    ui.toast('영상을 삭제했어요.', { actionLabel: '되돌리기', onAction: () => dispatch({ type: 'UPSERT_VIDEO', video: v }) });
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-2xl font-bold">
            <Film size={24} aria-hidden className="text-accent" /> 영상
          </h2>
          <p className="text-sm text-text-sub">
            방향을 먼저 보고, 만들 영상을 쌓고, 올린 영상을 기록해요.
            {nextUpload?.targetDate && (
              <>
                {' '}다음 업로드: <strong className="text-text">{nextUpload.title}</strong> ({formatKo(nextUpload.targetDate, 'M/d(EEEEE)')})
              </>
            )}
          </p>
        </div>
        <Button variant="primary" onClick={() => setForm({ mode: 'new', status: 'planned' })}>
          <Plus size={18} aria-hidden /> 만들 영상 추가
        </Button>
      </div>

      <ChannelCompass uploadedThisYear={uploadedThisYear} year={year} />
      <YearPlan
        year={year}
        onYear={(y) => {
          setYear(y);
          setMonth(null);
        }}
        months={months}
        month={month}
        onMonth={setMonth}
        currentMonth={today.startsWith(`${year}-`) ? Number(today.slice(5, 7)) : null}
      />

      {stalled.length > 0 && (
        <p role="note" className="flex items-start gap-2 rounded-[var(--radius-card)] border border-warn/40 bg-warn/10 p-3 text-sm">
          <Hourglass size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          <span>
            <strong>{stalled.length}편</strong>이 예정일을 넘겼거나 한 단계에 오래 머물러 있어요: {stalled.map((v) => v.title).join(', ')}. 한 편씩 끝까지 올려 보세요.
          </span>
        </p>
      )}

      <section aria-labelledby="board-title">
        <h3 id="board-title" className="mb-2 font-semibold text-text-sub">
          제작 보드{month !== null && ` — ${month}월 예정만`}
        </h3>
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[900px] grid-cols-5 gap-2">
            {BOARD.map((col) => {
              const items = data.videos.filter((v) => v.status === col.id && inFilter(v)).sort(byTarget);
              return (
                <section
                  key={col.id}
                  aria-label={`${col.label} ${items.length}편`}
                  className={`flex flex-col gap-2 rounded-[var(--radius-card)] border border-line p-2 ${col.id === 'idea' ? 'bg-resolution' : 'bg-hover/50'}`}
                >
                  <h4 className="flex items-center justify-between px-1 text-sm font-semibold">
                    <span className="inline-flex items-center gap-1">
                      {col.id === 'idea' && <Lightbulb size={14} aria-hidden className="text-star" />}
                      {col.label}
                    </span>
                    <span className="tabular rounded-full bg-surface px-2 text-xs text-text-sub">{items.length}</span>
                  </h4>
                  {col.id === 'idea' && (
                    <form onSubmit={quickAdd} className="flex gap-1">
                      <input
                        aria-label="영상 아이디어 빠르게 적기"
                        className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2 text-sm text-text"
                        value={quick}
                        onChange={(e) => setQuick(e.target.value)}
                        placeholder="떠오른 영상 아이디어"
                        maxLength={120}
                      />
                      <Button type="submit" className="px-2" aria-label="아이디어 추가">
                        <Plus size={16} aria-hidden />
                      </Button>
                    </form>
                  )}
                  {items.map((v) => (
                    <VideoCard
                      key={v.id}
                      video={v}
                      principles={principles}
                      today={today}
                      onEdit={() => setForm({ mode: 'edit', video: v })}
                      onMove={(d) => move(v, d)}
                    />
                  ))}
                  {items.length === 0 && col.id !== 'idea' && <p className="px-1 py-3 text-center text-xs text-text-sub">비어 있음</p>}
                </section>
              );
            })}
          </div>
        </div>
      </section>

      <section aria-labelledby="archive-title" className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
        <h3 id="archive-title" className="mb-2 font-semibold">
          ✅ {year}년{month !== null && ` ${month}월`}에 올린 영상 ({archive.length})
        </h3>
        {archive.length === 0 ? (
          <p className="text-sm text-text-sub">아직 없어요. 보드에서 ‘업로드 완료!’를 누르면 여기에 쌓여요.</p>
        ) : (
          <ol className="divide-y divide-line">
            {archive.map((v, i) => {
              const kept = v.checks.filter((id) => principles.some((p) => p.id === id)).length;
              return (
                <li key={v.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 py-2">
                  <span className="tabular w-8 text-right text-sm font-bold text-done">{archive.length - i}</span>
                  <span className="tabular w-20 text-sm text-text-sub">{v.uploadedAt && formatKo(v.uploadedAt, 'M/d(EEEEE)')}</span>
                  <button type="button" onClick={() => setForm({ mode: 'edit', video: v })} className="min-h-11 min-w-[12rem] flex-1 text-left font-medium hover:underline">
                    {v.title}
                    {v.series && <span className="ml-2 rounded bg-accent-soft px-1.5 text-[11px] text-accent">{v.series}</span>}
                  </button>
                  {principles.length > 0 && (
                    <span className={`text-xs ${kept === principles.length ? 'font-semibold text-done' : kept < principles.length / 2 ? 'font-semibold text-warn' : 'text-text-sub'}`}>
                      기준 {kept}/{principles.length}
                    </span>
                  )}
                  {v.url ? (
                    <a
                      href={v.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 rounded px-2 text-sm text-accent hover:bg-hover"
                    >
                      <ExternalLink size={14} aria-hidden /> 영상 보기
                    </a>
                  ) : (
                    <span className="px-2 text-xs text-text-sub">주소 없음</span>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </section>

      {form && (
        <VideoForm
          initial={form.mode === 'edit' ? form.video : undefined}
          defaultStatus={form.mode === 'new' ? form.status : undefined}
          principles={principles}
          seriesOptions={seriesOptions}
          onClose={() => setForm(null)}
          onDelete={form.mode === 'edit' ? () => void remove(form.video) : undefined}
          onSave={(v) => {
            dispatch({ type: 'UPSERT_VIDEO', video: v });
            setForm(null);
          }}
        />
      )}
    </div>
  );
}
