import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Principle, Video, VideoStatus } from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { newId } from '../../utils/id';
import { todayStr } from '../../utils/date';
import { VIDEO_STATUSES } from './videoStats';

const inputCls = 'min-h-11 w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-text';
const labelCls = 'mb-1 block text-sm font-medium text-text-sub';

interface VideoFormProps {
  initial?: Video;
  defaultStatus?: VideoStatus;
  principles: Principle[];
  seriesOptions: string[];
  onSave: (v: Video) => void;
  onDelete?: () => void;
  onClose: () => void;
}

/** http(s) 주소만 링크로 저장한다(javascript: 등 차단). */
export function safeUrl(s: string): string | undefined {
  const t = s.trim();
  if (!t) return undefined;
  return /^https?:\/\//i.test(t) ? t : undefined;
}

export function VideoForm({ initial, defaultStatus, principles, seriesOptions, onSave, onDelete, onClose }: VideoFormProps) {
  const [title, setTitle] = useState(initial?.title ?? '');
  const [series, setSeries] = useState(initial?.series ?? '');
  const [status, setStatus] = useState<VideoStatus>(initial?.status ?? defaultStatus ?? 'idea');
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [uploadedAt, setUploadedAt] = useState(initial?.uploadedAt ?? '');
  const [url, setUrl] = useState(initial?.url ?? '');
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [checks, setChecks] = useState<string[]>(initial?.checks ?? []);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return setError('영상 제목(가제)을 입력해 주세요.');
    if (url.trim() && !safeUrl(url)) return setError('영상 주소는 https:// 로 시작해야 해요.');
    const today = todayStr();
    const now = new Date().toISOString();
    const uploaded = status === 'uploaded';
    onSave({
      id: initial?.id ?? newId('vid'),
      title: title.trim(),
      series: series.trim() || undefined,
      status,
      statusSince: initial && initial.status === status ? initial.statusSince : today,
      targetDate: targetDate || undefined,
      uploadedAt: uploaded ? uploadedAt || today : undefined,
      url: safeUrl(url),
      memo: memo.trim() || undefined,
      checks: checks.filter((id) => principles.some((p) => p.id === id)),
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <Modal
      title={initial ? '영상 수정' : '만들 영상 추가'}
      onClose={onClose}
      size="lg"
      footer={
        <>
          {onDelete && (
            <Button variant="danger" onClick={onDelete} className="mr-auto">
              삭제
            </Button>
          )}
          <Button onClick={onClose}>취소</Button>
          <Button variant="primary" type="submit" form="video-form">
            저장
          </Button>
        </>
      }
    >
      <form id="video-form" onSubmit={submit} className="grid gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="vf-title" className={labelCls}>영상 제목 (가제)</label>
          <input id="vf-title" className={inputCls} value={title} onChange={(e) => setTitle(e.target.value)} maxLength={120} />
        </div>
        <div>
          <label htmlFor="vf-series" className={labelCls}>시리즈·주제 묶음</label>
          <input id="vf-series" className={inputCls} list="vf-series-list" value={series} onChange={(e) => setSeries(e.target.value)} placeholder="예: 수업에 바로 쓰는 AI" maxLength={40} />
          <datalist id="vf-series-list">
            {seriesOptions.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor="vf-status" className={labelCls}>진행 단계</label>
          <select id="vf-status" className={inputCls} value={status} onChange={(e) => setStatus(e.target.value as VideoStatus)}>
            {VIDEO_STATUSES.map((s) => (
              <option key={s.id} value={s.id}>{s.label}</option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="vf-target" className={labelCls}>업로드 예정일</label>
          <input id="vf-target" type="date" className={inputCls} value={targetDate} onChange={(e) => setTargetDate(e.target.value)} />
        </div>
        {status === 'uploaded' ? (
          <div>
            <label htmlFor="vf-uploaded" className={labelCls}>실제 업로드일</label>
            <input id="vf-uploaded" type="date" className={inputCls} value={uploadedAt} onChange={(e) => setUploadedAt(e.target.value)} />
          </div>
        ) : (
          <div aria-hidden />
        )}
        <div className="sm:col-span-2">
          <label htmlFor="vf-url" className={labelCls}>영상 주소 (올린 뒤)</label>
          <input id="vf-url" type="url" inputMode="url" className={inputCls} value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://" />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="vf-memo" className={labelCls}>핵심 메시지 · 메모</label>
          <textarea
            id="vf-memo"
            rows={3}
            className={`${inputCls} py-2`}
            value={memo}
            onChange={(e) => setMemo(e.target.value)}
            placeholder="이 영상을 본 교육자가 가져갈 한 가지는?"
            maxLength={1000}
          />
        </div>
        <fieldset className="sm:col-span-2">
          <legend className={labelCls}>방향성 점검 — 이 영상이 지키는 기준</legend>
          {principles.length === 0 ? (
            <p className="text-sm text-text-sub">‘채널 방향’에서 꼭 지킬 기준을 적어 두면 여기서 하나씩 체크할 수 있어요.</p>
          ) : (
            <ul className="space-y-1">
              {principles.map((p) => (
                <li key={p.id}>
                  <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-[var(--radius-cell)] px-1 hover:bg-hover">
                    <input
                      type="checkbox"
                      className="size-5 accent-[var(--color-accent)]"
                      checked={checks.includes(p.id)}
                      onChange={() => setChecks((c) => (c.includes(p.id) ? c.filter((x) => x !== p.id) : [...c, p.id]))}
                    />
                    <span className="text-sm">{p.text}</span>
                  </label>
                </li>
              ))}
            </ul>
          )}
        </fieldset>
        {error && (
          <p role="alert" className="text-sm font-medium text-holiday sm:col-span-2">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
