import { ChevronLeft, ChevronRight, Target } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';
import { IconButton } from '../../components/Button';
import type { MonthVideoCount } from './videoStats';

interface YearPlanProps {
  year: number;
  onYear: (y: number) => void;
  months: MonthVideoCount[];
  /** 선택된 달(1~12). null이면 전체 */
  month: number | null;
  onMonth: (m: number | null) => void;
  currentMonth: number | null;
}

/** 올해 영상 방향과 목표 편수, 월별 예정·업로드 띠. 달을 누르면 그 달 영상만 본다. */
export function YearPlan({ year, onYear, months, month, onMonth, currentMonth }: YearPlanProps) {
  const { data, dispatch } = usePlanner();
  const key = String(year);
  const goal = data.channel.yearGoals[key] ?? { targetCount: 0, focus: '' };
  const uploaded = months.reduce((s, m) => s + m.uploaded, 0);
  const planned = months.reduce((s, m) => s + m.planned, 0);
  const ratio = goal.targetCount > 0 ? Math.min(1, uploaded / goal.targetCount) : 0;
  const max = Math.max(1, ...months.map((m) => m.uploaded + m.planned));

  return (
    <section aria-labelledby="yp-title" className="rounded-[var(--radius-card)] border border-line bg-surface p-4 shadow-[var(--shadow-card)]">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <h3 id="yp-title" className="flex items-center gap-2 text-lg font-bold">
          <Target size={20} aria-hidden className="text-accent" /> 연간 영상 계획
        </h3>
        <div className="ml-auto flex items-center">
          <IconButton label="이전 해" onClick={() => onYear(year - 1)}>
            <ChevronLeft size={18} aria-hidden />
          </IconButton>
          <span className="tabular px-1 font-bold" aria-live="polite">{year}년</span>
          <IconButton label="다음 해" onClick={() => onYear(year + 1)}>
            <ChevronRight size={18} aria-hidden />
          </IconButton>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="yp-focus" className="mb-1 block text-sm font-medium text-text-sub">
            {year}년 영상 방향 — 어떤 영상을 올릴까?
          </label>
          <textarea
            id="yp-focus"
            rows={3}
            className="w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 py-2 text-text"
            value={goal.focus}
            onChange={(e) => dispatch({ type: 'SET_VIDEO_YEAR_GOAL', year: key, patch: { focus: e.target.value } })}
            placeholder={'예: 상반기 – 수업 설계에 AI 쓰기 기초 시리즈\n하반기 – 과정 중심 평가·AI 윤리 심화'}
            maxLength={1000}
          />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="yp-target" className="text-sm font-medium text-text-sub">
            올해 목표 편수
          </label>
          <input
            id="yp-target"
            type="number"
            min={0}
            max={999}
            className="tabular min-h-11 w-28 rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-text"
            value={goal.targetCount || ''}
            onChange={(e) =>
              dispatch({ type: 'SET_VIDEO_YEAR_GOAL', year: key, patch: { targetCount: Math.max(0, Math.min(999, Number(e.target.value) || 0)) } })
            }
            placeholder="예: 24"
          />
          <p className="text-sm">
            <strong className="tabular text-2xl text-done">{uploaded}</strong>
            <span className="text-text-sub"> 편 올림{goal.targetCount > 0 && ` / 목표 ${goal.targetCount}편`}</span>
            {planned > 0 && <span className="text-text-sub"> · 예정 {planned}편</span>}
          </p>
          {goal.targetCount > 0 && (
            <div
              role="progressbar"
              aria-label="올해 목표 대비 업로드"
              aria-valuemin={0}
              aria-valuemax={goal.targetCount}
              aria-valuenow={uploaded}
              className="h-3 overflow-hidden rounded-full bg-hover"
            >
              <div className="h-full rounded-full bg-done transition-[width]" style={{ width: `${ratio * 100}%` }} />
            </div>
          )}
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex items-center justify-between text-xs text-text-sub">
          <span>
            월별 <span className="inline-block size-2 rounded-sm bg-done align-middle" aria-hidden /> 올림{' '}
            <span className="ml-1 inline-block size-2 rounded-sm border border-accent bg-accent-soft align-middle" aria-hidden /> 예정 · 달을 누르면 그 달 영상만 봐요
          </span>
          {month !== null && (
            <button type="button" onClick={() => onMonth(null)} className="min-h-8 rounded px-2 font-medium text-accent hover:bg-hover">
              전체 보기
            </button>
          )}
        </div>
        <div className="grid grid-cols-6 gap-1 sm:grid-cols-12" role="group" aria-label="월별 영상 수">
          {months.map((m) => {
            const active = month === m.month;
            return (
              <button
                key={m.month}
                type="button"
                aria-pressed={active}
                aria-label={`${m.month}월: 올림 ${m.uploaded}편, 예정 ${m.planned}편`}
                onClick={() => onMonth(active ? null : m.month)}
                className={`flex min-h-16 flex-col items-stretch justify-end gap-0.5 rounded-[var(--radius-cell)] border p-1 text-xs hover:bg-hover ${
                  active ? 'border-accent ring-2 ring-accent/40' : 'border-line'
                } ${currentMonth === m.month ? 'bg-accent-soft/60' : ''}`}
              >
                <span className="flex h-8 items-end justify-center gap-0.5" aria-hidden>
                  {m.uploaded > 0 && <span className="w-2.5 rounded-sm bg-done" style={{ height: `${(m.uploaded / max) * 100}%` }} />}
                  {m.planned > 0 && (
                    <span className="w-2.5 rounded-sm border border-accent bg-accent-soft" style={{ height: `${(m.planned / max) * 100}%` }} />
                  )}
                </span>
                <span className="tabular text-center font-medium">{m.month}월</span>
                <span className="tabular text-center text-[11px] text-text-sub">
                  {m.uploaded}
                  {m.planned > 0 && `+${m.planned}`}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
