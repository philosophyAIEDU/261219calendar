import { useMemo } from 'react';
import { Flag } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { addDaysStr, diffDays, todayStr } from '../../utils/date';
import { expandEvent } from '../events/expandRecurring';

/** D-day 칩: D-day 표시를 켠 일정(다음 회차)과 프로젝트 목표일. 지나간 것은 자동으로 숨긴다. */
export function DdayChips() {
  const { data } = usePlanner();
  const { openEditEvent, openProject } = useUi();
  const today = todayStr();
  const chips = useMemo(() => {
    const horizon = addDaysStr(today, 400);
    const evChips = data.events
      .filter((e) => e.showDday)
      .map((e) => expandEvent(e, today, horizon)[0])
      .filter((o) => o !== undefined)
      .map((o) => ({ key: o.event.id, label: o.event.title, days: diffDays(o.start, today), onClick: () => openEditEvent(o), color: undefined as string | undefined }));
    const pjChips = data.projects
      .filter((p) => p.status !== 'done' && p.targetDate && p.targetDate >= today)
      .map((p) => ({ key: p.id, label: p.name, days: diffDays(p.targetDate!, today), onClick: () => openProject(p.id), color: p.color }));
    return [...evChips, ...pjChips].sort((a, b) => a.days - b.days).slice(0, 8);
  }, [data.events, data.projects, today, openEditEvent, openProject]);

  if (chips.length === 0) return null;
  return (
    <ul className="no-print flex gap-2 overflow-x-auto pb-1" aria-label="D-day">
      {chips.map((c) => (
        <li key={c.key} className="shrink-0">
          <button
            type="button"
            onClick={c.onClick}
            className="flex min-h-9 items-center gap-1.5 rounded-full border border-line bg-surface px-3 text-sm hover:bg-hover"
          >
            {c.color && <Flag size={13} style={{ color: c.color }} fill="currentColor" aria-label="프로젝트 마감" />}
            <span className="max-w-40 truncate">{c.label}</span>
            <strong className={`tabular ${c.days <= 7 ? 'text-holiday' : 'text-accent'}`}>{c.days === 0 ? 'D-DAY' : `D-${c.days}`}</strong>
          </button>
        </li>
      ))}
    </ul>
  );
}
