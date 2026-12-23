import { useState } from 'react';
import type { FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { PrepItem, Priority, Todo } from '../../types';
import { Modal } from '../../components/Modal';
import { Button, IconButton } from '../../components/Button';
import { ScheduleFields, type Schedule } from '../../components/ScheduleEditor';
import { newId } from '../../utils/id';
import { timeRangeError } from '../../utils/date';

const inputCls = 'min-h-11 w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-text';
const labelCls = 'mb-1 block text-sm font-medium text-text-sub';

interface TodoFormProps {
  /** 고칠 할 일. 없으면 새 할 일 */
  initial?: Todo;
  /** 새 할 일을 만들 때 미리 채울 제목 */
  draftText?: string;
  onSave: (t: Todo) => void;
  onDelete?: () => void;
  onClose: () => void;
}

const trimOrUndef = (s: string) => s.trim() || undefined;

/**
 * 할 일 자세히 적기·고치기. 수업·강의·모임 준비처럼 내용이 많은 할 일을 위해
 * 장소, 할 내용(커리큘럼), 준비할 것(체크리스트), 메모를 함께 적는다.
 */
export function TodoForm({ initial, draftText, onSave, onDelete, onClose }: TodoFormProps) {
  const [text, setText] = useState(initial?.text ?? draftText ?? '');
  const [schedule, setSchedule] = useState<Schedule>({ date: initial?.dueDate, startTime: initial?.startTime, endTime: initial?.endTime });
  const [priority, setPriority] = useState<Priority>(initial?.priority ?? 'normal');
  const [place, setPlace] = useState(initial?.place ?? '');
  const [plan, setPlan] = useState(initial?.plan ?? '');
  const [prep, setPrep] = useState<PrepItem[]>(initial?.prep ?? []);
  const [prepDraft, setPrepDraft] = useState('');
  const [memo, setMemo] = useState(initial?.memo ?? '');
  const [error, setError] = useState('');

  const addPrep = () => {
    const t = prepDraft.trim();
    if (!t) return;
    setPrep((p) => [...p, { id: newId('prep'), text: t, done: false }]);
    setPrepDraft('');
  };

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return setError('할 일을 입력해 주세요.');
    const err = timeRangeError(schedule.startTime, schedule.endTime);
    if (err) return setError(err);
    // 입력칸에 적어 두고 [추가]를 안 누른 준비물도 함께 저장한다
    const pending = prepDraft.trim() ? [{ id: newId('prep'), text: prepDraft.trim(), done: false }] : [];
    const items = [...prep, ...pending].filter((p) => p.text.trim());
    onSave({
      id: initial?.id ?? newId('todo'),
      order: initial?.order ?? 0,
      done: initial?.done ?? false,
      doneAt: initial?.doneAt,
      carriedTo: initial?.carriedTo,
      carriedFrom: initial?.carriedFrom,
      text: text.trim(),
      priority,
      dueDate: schedule.date,
      startTime: schedule.date ? schedule.startTime : undefined,
      endTime: schedule.date ? schedule.endTime : undefined,
      place: trimOrUndef(place),
      plan: trimOrUndef(plan),
      prep: items.length ? items : undefined,
      memo: trimOrUndef(memo),
    });
  };

  return (
    <Modal
      title={initial ? '할 일 고치기' : '할 일 자세히 적기'}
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
          <Button variant="primary" type="submit" form="todo-form">
            저장
          </Button>
        </>
      }
    >
      <form id="todo-form" onSubmit={submit} className="space-y-4">
        <div>
          <label htmlFor="tf-text" className={labelCls}>할 일</label>
          <input id="tf-text" className={inputCls} value={text} onChange={(e) => setText(e.target.value)} maxLength={100} placeholder="예: 3주차 수업 준비" />
        </div>
        <div className="grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
          <ScheduleFields value={schedule} label="할 일" onChange={(v) => { setSchedule(v); setError(''); }} />
          <div>
            <label htmlFor="tf-priority" className="block text-xs text-text-sub">우선순위</label>
            <select id="tf-priority" className="min-h-11 rounded-[var(--radius-cell)] border border-line bg-surface px-2 text-sm" value={priority} onChange={(e) => setPriority(e.target.value as Priority)}>
              <option value="high">높음</option>
              <option value="normal">보통</option>
              <option value="low">낮음</option>
            </select>
          </div>
        </div>
        <div>
          <label htmlFor="tf-place" className={labelCls}>장소</label>
          <input id="tf-place" className={inputCls} value={place} onChange={(e) => setPlace(e.target.value)} maxLength={100} placeholder="예: 본관 302호, 온라인(줌)" />
        </div>
        <div>
          <label htmlFor="tf-plan" className={labelCls}>할 내용 · 커리큘럼</label>
          <textarea
            id="tf-plan"
            rows={5}
            className={`${inputCls} py-2`}
            value={plan}
            onChange={(e) => setPlan(e.target.value)}
            maxLength={3000}
            placeholder={'예:\n1. 도입 – 지난 시간 복습 (10분)\n2. 본론 – 오늘 주제 설명과 실습 (40분)\n3. 정리 – 질문 받기, 다음 시간 안내 (10분)'}
          />
        </div>
        <fieldset>
          <legend className={labelCls}>
            준비할 것 {prep.length > 0 && <span className="tabular font-normal">({prep.filter((p) => p.done).length}/{prep.length} 준비됨)</span>}
          </legend>
          <ul className="space-y-1">
            {prep.map((p, i) => (
              <li key={p.id} className="flex items-center gap-1">
                <input
                  type="checkbox"
                  className="size-5 shrink-0"
                  checked={p.done}
                  aria-label={`${p.text || `준비물 ${i + 1}`} 준비됨`}
                  onChange={() => setPrep((list) => list.map((x) => (x.id === p.id ? { ...x, done: !x.done } : x)))}
                />
                <input
                  aria-label={`준비물 ${i + 1}`}
                  className={`${inputCls} min-w-0 flex-1 ${p.done ? 'text-text-sub line-through' : ''}`}
                  value={p.text}
                  maxLength={100}
                  onChange={(e) => setPrep((list) => list.map((x) => (x.id === p.id ? { ...x, text: e.target.value } : x)))}
                />
                <IconButton label={`준비물 ${i + 1} 삭제`} onClick={() => setPrep((list) => list.filter((x) => x.id !== p.id))}>
                  <Trash2 size={16} aria-hidden />
                </IconButton>
              </li>
            ))}
          </ul>
          <div className="mt-1 flex gap-1">
            <input
              aria-label="새 준비물"
              className={`${inputCls} min-w-0 flex-1`}
              value={prepDraft}
              maxLength={100}
              placeholder="예: 발표 자료, 출석부, 실습 유인물 20부"
              onChange={(e) => setPrepDraft(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  addPrep();
                }
              }}
            />
            <Button onClick={addPrep} aria-label="준비물 추가">
              <Plus size={16} aria-hidden /> 추가
            </Button>
          </div>
        </fieldset>
        <div>
          <label htmlFor="tf-memo" className={labelCls}>메모</label>
          <textarea id="tf-memo" rows={2} className={`${inputCls} py-2`} value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={1000} placeholder="예: 끝나고 과제 공지하기" />
        </div>
        {error && <p role="alert" className="text-sm font-medium text-holiday">{error}</p>}
      </form>
    </Modal>
  );
}
