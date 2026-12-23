import { useMemo, useState } from 'react';
import { ChevronDown, MapPin, Search } from 'lucide-react';
import type { DateStr, MonthKey, PlannerData, Todo } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { Modal } from '../../components/Modal';
import { formatKo } from '../../utils/date';
import { hasDetails, TodoDetails } from './TodoList';

export interface DoneEntry {
  todo: Todo;
  /** 할 일을 적어 둔 달 */
  month: MonthKey;
  /** 완료한 날(예전 데이터라 기록이 없으면 마감일) */
  date?: DateStr;
}

/** 완료한 할 일 전체를 "한 달 단위"로 묶어 최근 것부터. 완료한 날이 없던 예전 데이터는 적어 둔 달로 묶는다. */
export function collectDone(data: PlannerData): { month: MonthKey; items: DoneEntry[] }[] {
  const entries: DoneEntry[] = [];
  for (const [month, note] of Object.entries(data.monthNotes)) {
    for (const t of note.todos) if (t.done) entries.push({ todo: t, month, date: t.doneAt ?? t.dueDate });
  }
  const groups = new Map<MonthKey, DoneEntry[]>();
  for (const e of entries) {
    const key = e.todo.doneAt ? e.todo.doneAt.slice(0, 7) : e.month;
    groups.set(key, [...(groups.get(key) ?? []), e]);
  }
  return [...groups.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([month, items]) => ({ month, items: items.sort((a, b) => (b.date ?? '').localeCompare(a.date ?? '')) }));
}

export function DoneLogDialog() {
  const { data } = usePlanner();
  const { closeDialog } = useUi();
  const [q, setQ] = useState('');
  const [openId, setOpenId] = useState<string | null>(null);
  const all = useMemo(() => collectDone(data), [data]);
  const groups = useMemo(() => {
    const k = q.trim().toLowerCase();
    if (!k) return all;
    const hit = (t: Todo) =>
      [t.text, t.place, t.plan, t.memo, ...(t.prep?.map((p) => p.text) ?? [])].some((s) => s?.toLowerCase().includes(k));
    return all.map((g) => ({ ...g, items: g.items.filter((e) => hit(e.todo)) })).filter((g) => g.items.length > 0);
  }, [all, q]);
  const total = all.reduce((s, g) => s + g.items.length, 0);

  return (
    <Modal title={`✔ 한 일 모아보기 (${total})`} onClose={closeDialog} size="lg">
      <label className="mb-3 flex items-center gap-2 rounded-[var(--radius-cell)] border border-line px-3">
        <Search size={16} className="text-text-sub" aria-hidden />
        <input
          aria-label="한 일 검색"
          className="min-h-11 flex-1 bg-transparent outline-none"
          placeholder="한 일, 장소, 내용으로 찾기"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      {groups.length === 0 ? (
        <p className="py-6 text-center text-sm text-text-sub">
          {total === 0 ? '아직 완료한 할 일이 없어요. 이달의 할 일을 체크하면 여기에 쌓여요.' : '찾는 내용이 없어요.'}
        </p>
      ) : (
        <div className="space-y-4">
          {groups.map((g) => (
            <section key={g.month} aria-label={`${formatKo(`${g.month}-01`, 'yyyy년 M월')}에 한 일`}>
              <h3 className="sticky top-0 mb-1 flex items-baseline justify-between bg-surface py-1 font-semibold">
                {formatKo(`${g.month}-01`, 'yyyy년 M월')}
                <span className="tabular text-sm font-normal text-done">{g.items.length}개 해냄</span>
              </h3>
              <ul className="divide-y divide-line">
                {g.items.map(({ todo: t, date }) => {
                  const open = openId === t.id;
                  return (
                    <li key={t.id} className="py-1">
                      <div className="flex items-center gap-2">
                        <span className="tabular w-[4.5rem] shrink-0 text-sm text-text-sub">{date ? formatKo(date, 'M/d(EEEEE)') : ''}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block break-words">{t.text}</span>
                          {t.place && (
                            <span className="inline-flex items-center gap-0.5 text-xs text-text-sub">
                              <MapPin size={11} aria-hidden />
                              {t.place}
                            </span>
                          )}
                        </span>
                        {hasDetails(t) && (
                          <button
                            type="button"
                            aria-expanded={open}
                            aria-label={`${t.text} 자세히 ${open ? '접기' : '보기'}`}
                            onClick={() => setOpenId(open ? null : t.id)}
                            className="inline-flex size-11 shrink-0 items-center justify-center rounded hover:bg-hover"
                          >
                            <ChevronDown size={16} className={open ? 'rotate-180' : ''} aria-hidden />
                          </button>
                        )}
                      </div>
                      {open && (
                        <div className="mt-1 pl-20">
                          <TodoDetails todo={t} />
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          ))}
        </div>
      )}
    </Modal>
  );
}
