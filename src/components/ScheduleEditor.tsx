import { useId, useState } from 'react';
import type { DateStr } from '../types';
import { timeRangeError } from '../utils/date';
import { Button } from './Button';

export interface Schedule {
  date?: DateStr;
  startTime?: string;
  endTime?: string;
}

const inputCls = 'min-h-11 min-w-0 rounded-[var(--radius-cell)] border border-line bg-surface px-2 text-sm text-text';

/** 날짜 + 시작·끝 시간 입력 칸. 날짜가 없으면 시간 칸은 잠긴다(시간만 있는 할 일은 달력에 놓을 곳이 없으므로). */
export function ScheduleFields({ value, onChange, label }: { value: Schedule; onChange: (v: Schedule) => void; label: string }) {
  const id = useId();
  const noDate = !value.date;
  return (
    <div className="grid grid-cols-[minmax(0,1.4fr)_minmax(0,1fr)_minmax(0,1fr)] gap-1">
      <div>
        <label htmlFor={`${id}-d`} className="block text-xs text-text-sub">날짜</label>
        <input
          id={`${id}-d`}
          type="date"
          aria-label={`${label} 날짜`}
          className={`${inputCls} w-full`}
          value={value.date ?? ''}
          // 날짜를 지우면 시간도 함께 지운다
          onChange={(e) => onChange(e.target.value ? { ...value, date: e.target.value } : {})}
        />
      </div>
      <div>
        <label htmlFor={`${id}-s`} className="block text-xs text-text-sub">시작 시간</label>
        <input
          id={`${id}-s`}
          type="time"
          aria-label={`${label} 시작 시간`}
          className={`${inputCls} w-full disabled:opacity-50`}
          disabled={noDate}
          title={noDate ? '날짜를 먼저 정해 주세요' : undefined}
          value={value.startTime ?? ''}
          onChange={(e) => onChange({ ...value, startTime: e.target.value || undefined })}
        />
      </div>
      <div>
        <label htmlFor={`${id}-e`} className="block text-xs text-text-sub">끝나는 시간</label>
        <input
          id={`${id}-e`}
          type="time"
          aria-label={`${label} 끝나는 시간`}
          className={`${inputCls} w-full disabled:opacity-50`}
          disabled={noDate}
          title={noDate ? '날짜를 먼저 정해 주세요' : undefined}
          value={value.endTime ?? ''}
          onChange={(e) => onChange({ ...value, endTime: e.target.value || undefined })}
        />
      </div>
    </div>
  );
}

/** 이미 있는 할 일의 날짜·시간 고치기. 저장을 눌렀을 때만 반영하고, 시간이 거꾸로면 저장하지 않는다. */
export function ScheduleEditor({ initial, label, onSave, onCancel }: { initial: Schedule; label: string; onSave: (v: Schedule) => void; onCancel: () => void }) {
  const [draft, setDraft] = useState<Schedule>(initial);
  const [error, setError] = useState<string | null>(null);
  return (
    <div className="mt-1 space-y-1 rounded-[var(--radius-cell)] border border-line bg-bg p-2">
      <ScheduleFields value={draft} label={label} onChange={(v) => { setDraft(v); setError(null); }} />
      {error && <p role="alert" className="text-xs text-holiday">{error}</p>}
      <div className="flex justify-end gap-1">
        <Button className="min-h-9" onClick={onCancel}>취소</Button>
        <Button
          variant="primary"
          className="min-h-9"
          onClick={() => {
            const err = timeRangeError(draft.startTime, draft.endTime);
            if (err) return setError(err);
            onSave(draft);
          }}
        >
          저장
        </Button>
      </div>
    </div>
  );
}
