import { useState } from 'react';
import type { FormEvent } from 'react';
import { Star, Trash2 } from 'lucide-react';
import type { Category, DateStr, PlannerEvent, RepeatRule } from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { newId } from '../../utils/id';

export interface EventFormProps {
  categories: Category[];
  /** 수정할 때 원본 일정 */
  initial?: PlannerEvent;
  defaultDate: DateStr;
  onSave: (e: PlannerEvent) => void;
  onDelete?: () => void;
  onClose: () => void;
}

interface Draft {
  title: string;
  startDate: DateStr;
  endDate: DateStr;
  allDay: boolean;
  startTime: string;
  endTime: string;
  categoryId: string;
  location: string;
  memo: string;
  important: boolean;
  showDday: boolean;
  repeat: RepeatRule;
  repeatUntil: string;
}

export function validateDraft(d: Pick<Draft, 'title' | 'startDate' | 'endDate' | 'allDay' | 'startTime' | 'endTime'>): string | null {
  if (!d.title.trim()) return '제목을 입력해 주세요.';
  if (d.title.length > 100) return '제목은 100자까지 쓸 수 있어요.';
  if (!d.startDate || !d.endDate) return '날짜를 입력해 주세요.';
  if (d.endDate < d.startDate) return '종료일이 시작일보다 앞설 수 없어요.';
  if (!d.allDay && d.startDate === d.endDate && d.startTime && d.endTime && d.endTime < d.startTime) {
    return '종료 시각이 시작 시각보다 앞설 수 없어요.';
  }
  return null;
}

const inputCls =
  'min-h-11 w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-base text-text placeholder:text-text-sub';
const labelCls = 'mb-1 block text-sm font-medium text-text-sub';

export function EventForm({ categories, initial, defaultDate, onSave, onDelete, onClose }: EventFormProps) {
  const [d, setD] = useState<Draft>(() => ({
    title: initial?.title ?? '',
    startDate: initial?.startDate ?? defaultDate,
    endDate: initial?.endDate ?? defaultDate,
    allDay: initial?.allDay ?? true,
    startTime: initial?.startTime ?? '09:00',
    endTime: initial?.endTime ?? '10:00',
    categoryId: initial?.categoryId ?? categories[0]?.id ?? 'etc',
    location: initial?.location ?? '',
    memo: initial?.memo ?? '',
    important: initial?.important ?? false,
    showDday: initial?.showDday ?? false,
    repeat: initial?.repeat ?? 'none',
    repeatUntil: initial?.repeatUntil ?? '',
  }));
  const [error, setError] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((p) => ({ ...p, [k]: v }));

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const err = validateDraft(d);
    if (err) {
      setError(err);
      return;
    }
    const now = new Date().toISOString();
    onSave({
      id: initial?.id ?? newId('ev'),
      title: d.title.trim(),
      startDate: d.startDate,
      endDate: d.endDate,
      allDay: d.allDay,
      startTime: d.allDay ? undefined : d.startTime || undefined,
      endTime: d.allDay ? undefined : d.endTime || undefined,
      categoryId: d.categoryId,
      location: d.location.trim() || undefined,
      memo: d.memo || undefined,
      important: d.important,
      showDday: d.showDday,
      repeat: d.repeat,
      repeatUntil: d.repeat !== 'none' && d.repeatUntil ? d.repeatUntil : undefined,
      exceptions: initial?.exceptions,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <Modal
      title={initial ? '일정 수정' : '새 일정'}
      onClose={onClose}
      footer={
        <>
          {onDelete && (
            <Button variant="danger" onClick={onDelete} className="mr-auto">
              <Trash2 size={16} aria-hidden /> 삭제
            </Button>
          )}
          <Button onClick={onClose}>취소</Button>
          <Button variant="primary" type="submit" form="event-form">
            저장
          </Button>
        </>
      }
    >
      <form id="event-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="ev-title" className={labelCls}>
            제목 <span aria-hidden>*</span>
          </label>
          <input
            id="ev-title"
            className={inputCls}
            value={d.title}
            maxLength={100}
            required
            onChange={(e) => set('title', e.target.value)}
            placeholder="예: 팀 회의"
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ev-start" className={labelCls}>시작일</label>
            <input
              id="ev-start"
              type="date"
              className={inputCls}
              value={d.startDate}
              onChange={(e) => {
                const v = e.target.value;
                setD((p) => ({ ...p, startDate: v, endDate: p.endDate < v ? v : p.endDate }));
              }}
            />
          </div>
          <div>
            <label htmlFor="ev-end" className={labelCls}>종료일</label>
            <input id="ev-end" type="date" className={inputCls} value={d.endDate} onChange={(e) => set('endDate', e.target.value)} />
          </div>
        </div>
        <label className="flex min-h-11 items-center gap-2">
          <input type="checkbox" className="size-5" checked={d.allDay} onChange={(e) => set('allDay', e.target.checked)} />
          종일
        </label>
        {!d.allDay && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="ev-stime" className={labelCls}>시작 시각</label>
              <input id="ev-stime" type="time" className={inputCls} value={d.startTime} onChange={(e) => set('startTime', e.target.value)} />
            </div>
            <div>
              <label htmlFor="ev-etime" className={labelCls}>종료 시각</label>
              <input id="ev-etime" type="time" className={inputCls} value={d.endTime} onChange={(e) => set('endTime', e.target.value)} />
            </div>
          </div>
        )}
        <fieldset>
          <legend className={labelCls}>카테고리</legend>
          <div className="flex flex-wrap gap-2">
            {categories.map((c) => (
              <label
                key={c.id}
                className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3 ${
                  d.categoryId === c.id ? 'border-accent bg-accent-soft font-semibold' : 'border-line'
                }`}
              >
                <input
                  type="radio"
                  name="category"
                  className="sr-only"
                  checked={d.categoryId === c.id}
                  onChange={() => set('categoryId', c.id)}
                />
                <span className="size-3 rounded-full" style={{ background: c.color }} aria-hidden />
                {c.name}
              </label>
            ))}
          </div>
        </fieldset>
        <div className="flex flex-wrap gap-x-6">
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="size-5" checked={d.important} onChange={(e) => set('important', e.target.checked)} />
            <Star size={16} className="text-star" fill="currentColor" aria-hidden /> 주요 일정
          </label>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="size-5" checked={d.showDday} onChange={(e) => set('showDday', e.target.checked)} />
            D-day 표시
          </label>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="ev-repeat" className={labelCls}>반복</label>
            <select id="ev-repeat" className={inputCls} value={d.repeat} onChange={(e) => set('repeat', e.target.value as RepeatRule)}>
              <option value="none">없음</option>
              <option value="weekly">매주</option>
              <option value="monthly">매월</option>
              <option value="yearly">매년</option>
            </select>
          </div>
          {d.repeat !== 'none' && (
            <div>
              <label htmlFor="ev-until" className={labelCls}>반복 종료일 (선택)</label>
              <input id="ev-until" type="date" className={inputCls} value={d.repeatUntil} min={d.startDate} onChange={(e) => set('repeatUntil', e.target.value)} />
            </div>
          )}
        </div>
        <div>
          <label htmlFor="ev-loc" className={labelCls}>장소 (선택)</label>
          <input id="ev-loc" className={inputCls} value={d.location} maxLength={100} onChange={(e) => set('location', e.target.value)} />
        </div>
        <div>
          <label htmlFor="ev-memo" className={labelCls}>메모 (선택, {d.memo.length}/1000)</label>
          <textarea
            id="ev-memo"
            className={`${inputCls} min-h-24 py-2`}
            value={d.memo}
            maxLength={1000}
            onChange={(e) => set('memo', e.target.value)}
          />
        </div>
        {error && (
          <p role="alert" className="rounded-[var(--radius-cell)] bg-holiday-bg px-3 py-2 text-holiday">
            {error}
          </p>
        )}
      </form>
    </Modal>
  );
}
