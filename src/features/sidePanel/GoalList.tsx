import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { MonthKey } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useMonthNote } from './useMonthNote';
import { Section } from './Section';
import { IconButton } from '../../components/Button';
import { newId } from '../../utils/id';

export function ProgressBar({ done, total, label }: { done: number; total: number; label: string }) {
  const pct = total === 0 ? 0 : Math.round((done / total) * 100);
  return (
    <div className="flex items-center gap-2">
      <div
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={done}
        aria-valuetext={`${total}개 중 ${done}개 완료`}
        className="h-2 flex-1 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full rounded-full bg-accent transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <span className="tabular text-sm font-semibold">
        {done}/{total}
      </span>
    </div>
  );
}

export function GoalList({ month }: { month: MonthKey }) {
  const { dispatch } = usePlanner();
  const { goals } = useMonthNote(month);
  const [text, setText] = useState('');
  const done = goals.filter((g) => g.done).length;

  const add = () => {
    if (!text.trim() || goals.length >= 5) return;
    dispatch({ type: 'ADD_GOAL', month, goal: { id: newId('goal'), text: text.trim(), done: false } });
    setText('');
  };

  return (
    <Section id="goals" title="🎯 이달의 목표" extra={<span className="tabular text-sm text-text-sub">{done}/{goals.length}</span>}>
      {goals.length > 0 && <ProgressBar done={done} total={goals.length} label="이달의 목표 달성률" />}
      <ul className="mt-2 space-y-1">
        {goals.map((g) => (
          <li key={g.id} className="group">
            <div className="flex items-center gap-2">
              <input
                type="checkbox"
                className="size-5 shrink-0"
                checked={g.done}
                aria-label={`${g.text} 완료`}
                onChange={(e) => dispatch({ type: 'UPDATE_GOAL', month, id: g.id, patch: { done: e.target.checked } })}
              />
              <input
                aria-label="목표 내용"
                className={`min-h-11 min-w-0 flex-1 border-0 bg-transparent px-1 ${g.done ? 'text-text-sub line-through' : ''}`}
                value={g.text}
                maxLength={80}
                onChange={(e) => dispatch({ type: 'UPDATE_GOAL', month, id: g.id, patch: { text: e.target.value } })}
              />
              <IconButton label={`${g.text} 삭제`} onClick={() => dispatch({ type: 'DELETE_GOAL', month, id: g.id })}>
                <Trash2 size={16} className="text-text-sub" aria-hidden />
              </IconButton>
            </div>
            <input
              aria-label={`${g.text} 진행 메모`}
              placeholder="진행 메모 (선택)"
              className="ml-7 min-h-9 w-[calc(100%-1.75rem)] border-0 border-b border-dashed border-line bg-transparent px-1 text-sm text-text-sub"
              value={g.note ?? ''}
              maxLength={100}
              onChange={(e) => dispatch({ type: 'UPDATE_GOAL', month, id: g.id, patch: { note: e.target.value || undefined } })}
            />
          </li>
        ))}
      </ul>
      {goals.length < 5 ? (
        <form
          className="mt-2 flex gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            add();
          }}
        >
          <input
            aria-label="새 목표"
            placeholder={`목표 추가 (${goals.length}/5)`}
            className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2"
            value={text}
            maxLength={80}
            onChange={(e) => setText(e.target.value)}
          />
          <IconButton label="목표 추가" type="submit">
            <Plus size={18} aria-hidden />
          </IconButton>
        </form>
      ) : (
        <p className="mt-2 text-xs text-text-sub">목표는 최대 5개까지 — 적을수록 끝내기 쉬워요.</p>
      )}
    </Section>
  );
}
