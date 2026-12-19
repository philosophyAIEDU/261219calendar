import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';
import { IconButton } from '../../components/Button';
import { makeShortName } from '../../data/holidayNames';
import { shortLabel } from '../../utils/date';

/** 임시공휴일 등 계산할 수 없는 쉬는 날을 직접 추가 */
export function CustomHolidayEditor() {
  const { data, dispatch } = usePlanner();
  const [date, setDate] = useState('');
  const [name, setName] = useState('');
  const list = [...data.customHolidays].sort((a, b) => a.date.localeCompare(b.date));
  return (
    <div>
      {list.length > 0 && (
        <ul className="mb-2 space-y-1">
          {list.map((h) => (
            <li key={h.date + h.name} className="flex items-center gap-2">
              <span className="tabular w-24 text-holiday">{h.date.slice(0, 4)}. {shortLabel(h.date)}</span>
              <span className="flex-1">{h.name}</span>
              <IconButton label={`${h.name} 삭제`} onClick={() => dispatch({ type: 'DELETE_CUSTOM_HOLIDAY', date: h.date, name: h.name })}>
                <Trash2 size={16} className="text-text-sub" aria-hidden />
              </IconButton>
            </li>
          ))}
        </ul>
      )}
      <form
        className="flex flex-wrap gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!date || !name.trim()) return;
          dispatch({ type: 'ADD_CUSTOM_HOLIDAY', holiday: { date, name: name.trim(), shortName: makeShortName(name.trim()), type: 'temporary', isOff: true, source: 'user' } });
          setDate('');
          setName('');
        }}
      >
        <input type="date" aria-label="쉬는 날 날짜" className="min-h-11 rounded-[var(--radius-cell)] border border-line bg-surface px-2" value={date} onChange={(e) => setDate(e.target.value)} />
        <input aria-label="쉬는 날 이름" placeholder="예: 임시공휴일" className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2" value={name} maxLength={20} onChange={(e) => setName(e.target.value)} />
        <IconButton label="쉬는 날 추가" type="submit"><Plus size={18} aria-hidden /></IconButton>
      </form>
    </div>
  );
}
