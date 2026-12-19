import { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Clock, Plus, Trash2 } from 'lucide-react';
import { ScheduleEditor, ScheduleFields, type Schedule } from '../../components/ScheduleEditor';
import type { DateStr, Project } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { IconButton } from '../../components/Button';
import { newId } from '../../utils/id';
import { formatKo, formatTimeRange, shortLabel, timeRangeError, todayStr } from '../../utils/date';
import { isStageDone } from './projectStats';

const inputCls = 'min-h-11 min-w-0 rounded-[var(--radius-cell)] border border-line bg-surface px-2';

/** 단계별 할 일(해야 할 일)과 "한 일" 기록 */
export function ProjectDetail({ project }: { project: Project }) {
  const { dispatch } = usePlanner();
  const { toast } = useUi();
  const today = todayStr();
  const pid = project.id;
  const [newStage, setNewStage] = useState('');
  const [logText, setLogText] = useState('');
  const [logDate, setLogDate] = useState(today);
  const [editingTask, setEditingTask] = useState<string | null>(null);

  // "한 일" = 완료한 할 일(완료일 기준) + 직접 남긴 작업 기록, 최근 날짜부터
  const doneTimeline = useMemo(() => {
    const items: { date: DateStr; text: string; kind: 'task' | 'log'; id: string; stage?: string }[] = [];
    for (const s of project.stages) for (const t of s.tasks) if (t.done && t.doneAt) items.push({ date: t.doneAt, text: t.text, kind: 'task', id: t.id, stage: s.title });
    for (const l of project.logs) items.push({ date: l.date, text: l.text, kind: 'log', id: l.id });
    items.sort((a, b) => b.date.localeCompare(a.date));
    const groups = new Map<DateStr, typeof items>();
    for (const it of items) groups.set(it.date, [...(groups.get(it.date) ?? []), it]);
    return [...groups.entries()];
  }, [project]);

  return (
    <div className="grid gap-6 lg:grid-cols-[3fr_2fr]">
      <section aria-label="해야 할 일">
        <h3 className="mb-2 font-semibold">해야 할 일 <span className="text-sm font-normal text-text-sub">— 단계별로 잘게 나눌수록 끝내기 쉬워요</span></h3>
        <ol className="space-y-3">
          {project.stages.map((s, si) => (
            <li key={s.id} className={`rounded-[var(--radius-card)] border p-3 ${isStageDone(s) ? 'border-line bg-bg' : 'border-line'}`}>
              <div className="flex items-center gap-1">
                <span className="tabular flex size-6 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white" style={{ background: project.color }}>{si + 1}</span>
                <input
                  aria-label={`${si + 1}단계 이름`}
                  className="min-h-11 min-w-0 flex-1 border-0 bg-transparent px-1 font-semibold"
                  value={s.title}
                  maxLength={40}
                  onChange={(e) => dispatch({ type: 'UPDATE_STAGE', projectId: pid, stageId: s.id, patch: { title: e.target.value } })}
                />
                {s.tasks.length === 0 && (
                  <label className="flex min-h-11 items-center gap-1 text-sm text-text-sub">
                    <input type="checkbox" className="size-5" checked={s.done} onChange={(e) => dispatch({ type: 'UPDATE_STAGE', projectId: pid, stageId: s.id, patch: { done: e.target.checked } })} />
                    단계 완료
                  </label>
                )}
                <IconButton label={`${s.title} 단계 위로`} className="size-9" disabled={si === 0} onClick={() => dispatch({ type: 'MOVE_STAGE', projectId: pid, stageId: s.id, direction: -1 })}>
                  <ArrowUp size={15} aria-hidden />
                </IconButton>
                <IconButton label={`${s.title} 단계 아래로`} className="size-9" disabled={si === project.stages.length - 1} onClick={() => dispatch({ type: 'MOVE_STAGE', projectId: pid, stageId: s.id, direction: 1 })}>
                  <ArrowDown size={15} aria-hidden />
                </IconButton>
                <IconButton
                  label={`${s.title} 단계 삭제`}
                  className="size-9"
                  onClick={() => {
                    const snapshot = project;
                    dispatch({ type: 'DELETE_STAGE', projectId: pid, stageId: s.id });
                    toast('단계를 삭제했어요.', { onAction: () => dispatch({ type: 'UPSERT_PROJECT', project: snapshot }) });
                  }}
                >
                  <Trash2 size={15} className="text-text-sub" aria-hidden />
                </IconButton>
              </div>
              <ul className="mt-1 space-y-0.5">
                {s.tasks.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center gap-x-2 rounded hover:bg-hover">
                    <input
                      type="checkbox"
                      className="size-5 shrink-0"
                      checked={t.done}
                      aria-label={`${t.text} 완료`}
                      onChange={() => dispatch({ type: 'TOGGLE_TASK', projectId: pid, stageId: s.id, taskId: t.id, today })}
                    />
                    <input
                      aria-label="할 일 내용"
                      className={`min-h-10 min-w-0 flex-1 border-0 bg-transparent px-1 ${t.done ? 'text-text-sub line-through' : ''}`}
                      value={t.text}
                      maxLength={100}
                      onChange={(e) => dispatch({ type: 'UPDATE_TASK', projectId: pid, stageId: s.id, taskId: t.id, patch: { text: e.target.value } })}
                    />
                    {t.done && t.doneAt ? (
                      <span className="tabular shrink-0 text-xs text-done">✓ {shortLabel(t.doneAt)}</span>
                    ) : (
                      t.dueDate && (
                        <span className="tabular shrink-0 text-xs text-text-sub">
                          {shortLabel(t.dueDate)}
                          {(t.startTime || t.endTime) && <strong className="ml-1 font-semibold text-text">{formatTimeRange(t.startTime, t.endTime)}</strong>}
                        </span>
                      )
                    )}
                    {!t.done && (
                      <IconButton
                        label={`${t.text} 날짜·시간 정하기`}
                        className="size-9"
                        active={editingTask === t.id}
                        onClick={() => setEditingTask(editingTask === t.id ? null : t.id)}
                      >
                        <Clock size={14} aria-hidden />
                      </IconButton>
                    )}
                    <IconButton label={`${t.text} 삭제`} className="size-9" onClick={() => dispatch({ type: 'DELETE_TASK', projectId: pid, stageId: s.id, taskId: t.id })}>
                      <Trash2 size={14} className="text-text-sub" aria-hidden />
                    </IconButton>
                    {editingTask === t.id && !t.done && (
                      <div className="w-full pb-2 pl-7">
                        <ScheduleEditor
                          label={t.text}
                          initial={{ date: t.dueDate, startTime: t.startTime, endTime: t.endTime }}
                          onCancel={() => setEditingTask(null)}
                          onSave={(v) => {
                            dispatch({ type: 'UPDATE_TASK', projectId: pid, stageId: s.id, taskId: t.id, patch: { dueDate: v.date, startTime: v.startTime, endTime: v.endTime } });
                            setEditingTask(null);
                          }}
                        />
                      </div>
                    )}
                  </li>
                ))}
              </ul>
              <AddTaskForm onAdd={(text, sch) => dispatch({ type: 'ADD_TASK', projectId: pid, stageId: s.id, task: { id: newId('tsk'), text, done: false, dueDate: sch.date, startTime: sch.startTime, endTime: sch.endTime } })} stageTitle={s.title} />
            </li>
          ))}
        </ol>
        <form
          className="mt-3 flex gap-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!newStage.trim()) return;
            dispatch({ type: 'ADD_STAGE', projectId: pid, stage: { id: newId('stg'), title: newStage.trim(), done: false, tasks: [] } });
            setNewStage('');
          }}
        >
          <input aria-label="새 단계" placeholder="단계 추가" className={`${inputCls} flex-1`} value={newStage} maxLength={40} onChange={(e) => setNewStage(e.target.value)} />
          <IconButton label="단계 추가" type="submit"><Plus size={18} aria-hidden /></IconButton>
        </form>
      </section>

      <section aria-label="한 일 기록">
        <h3 className="mb-2 font-semibold">한 일 기록 <span className="text-sm font-normal text-text-sub">— 작은 진전도 남겨요</span></h3>
        <form
          className="mb-3 space-y-1"
          onSubmit={(e) => {
            e.preventDefault();
            if (!logText.trim()) return;
            dispatch({ type: 'ADD_LOG', projectId: pid, log: { id: newId('log'), date: logDate || today, text: logText.trim() } });
            setLogText('');
            toast('기록했어요. 한 걸음 더 나아갔어요!');
          }}
        >
          <input aria-label="오늘 한 일" placeholder="예: 3장 초고 2쪽 씀 / 로그인 화면 완성" className={`${inputCls} w-full`} value={logText} maxLength={120} onChange={(e) => setLogText(e.target.value)} />
          <div className="flex gap-1">
            <input type="date" aria-label="한 날짜" className={`${inputCls} flex-1`} value={logDate} max={today} onChange={(e) => setLogDate(e.target.value)} />
            <button type="submit" className="min-h-11 rounded-[var(--radius-cell)] bg-accent px-4 font-medium text-on-accent">기록</button>
          </div>
        </form>
        {doneTimeline.length === 0 ? (
          <p className="text-sm text-text-sub">아직 기록이 없어요. 할 일을 체크하거나 오늘 한 일을 적어 보세요.</p>
        ) : (
          <ol className="max-h-[28rem] space-y-3 overflow-y-auto border-l-2 pl-4 print-fit" style={{ borderColor: project.color }}>
            {doneTimeline.map(([date, items]) => (
              <li key={date} className="relative">
                <span className="absolute top-1.5 -left-[1.4rem] size-2.5 rounded-full" style={{ background: project.color }} aria-hidden />
                <div className="text-sm font-semibold text-text-sub">{formatKo(date, 'M월 d일 (EEE)')}</div>
                <ul>
                  {items.map((it) => (
                    <li key={it.kind + it.id} className="flex items-start gap-1 text-sm">
                      <span className="text-done" aria-hidden>✓</span>
                      <span className="min-w-0 flex-1 whitespace-pre-wrap">
                        {it.text}
                        {it.stage && <span className="text-xs text-text-sub"> · {it.stage}</span>}
                      </span>
                      {it.kind === 'log' && (
                        <IconButton label={`${it.text} 기록 삭제`} className="size-8" onClick={() => dispatch({ type: 'DELETE_LOG', projectId: pid, logId: it.id })}>
                          <Trash2 size={13} className="text-text-sub" aria-hidden />
                        </IconButton>
                      )}
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

function AddTaskForm({ onAdd, stageTitle }: { onAdd: (text: string, schedule: Schedule) => void; stageTitle: string }) {
  const [text, setText] = useState('');
  const [open, setOpen] = useState(false);
  const [schedule, setSchedule] = useState<Schedule>({});
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="mt-1 space-y-1"
      onSubmit={(e) => {
        e.preventDefault();
        if (!text.trim()) return;
        const err = timeRangeError(schedule.startTime, schedule.endTime);
        if (err) return setError(err);
        onAdd(text.trim(), schedule.date ? schedule : {});
        setText('');
        setSchedule({});
        setError(null);
      }}
    >
      <div className="flex gap-1">
        <input aria-label={`${stageTitle}에 할 일 추가`} placeholder="+ 할 일 추가 (Enter)" className={`${inputCls} flex-1 border-dashed text-sm`} value={text} maxLength={100} onChange={(e) => setText(e.target.value)} />
        <IconButton label={`${stageTitle} 새 할 일 날짜·시간 정하기`} active={open} onClick={() => setOpen(!open)}>
          <Clock size={16} aria-hidden />
        </IconButton>
      </div>
      {open && <ScheduleFields value={schedule} label={`${stageTitle} 새 할 일`} onChange={(v) => { setSchedule(v); setError(null); }} />}
      {error && <p role="alert" className="text-xs text-holiday">{error}</p>}
    </form>
  );
}
