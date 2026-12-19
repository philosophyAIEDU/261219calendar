import type { Holiday } from '../../types';
import { addDaysStr, shortLabel } from '../../utils/date';

interface Group {
  start: string;
  end: string;
  label: string;
}

/** 설날·추석 연휴 3일은 "2/6(토)~2/8(월) 설날 연휴"처럼 한 줄로 묶는다. */
export function groupHolidays(list: Holiday[]): Group[] {
  const off = list.filter((h) => h.isOff);
  const groups: Group[] = [];
  for (const h of off) {
    const festival = h.type === 'holiday' && (h.name.startsWith('설날') || h.name.startsWith('추석')) ? h.name.slice(0, 2) : null;
    const last = groups[groups.length - 1];
    if (festival && last && last.label === `${festival} 연휴` && addDaysStr(last.end, 1) === h.date) {
      last.end = h.date;
      continue;
    }
    groups.push({ start: h.date, end: h.date, label: festival ? `${festival} 연휴` : h.name });
  }
  return groups;
}

export function HolidayListStrip({ holidays, computed, year }: { holidays: Holiday[]; computed: boolean; year: number }) {
  const groups = groupHolidays(holidays);
  return (
    <section aria-labelledby="holiday-strip-title" className="rounded-[var(--radius-card)] border border-line bg-surface px-4 py-3 text-sm shadow-[var(--shadow-card)] print:py-1 print:text-[9px]">
      <h3 id="holiday-strip-title" className="mb-1 font-semibold">
        {year}년 공휴일·명절
        {computed && <span className="ml-2 text-xs font-normal text-text-sub">※ 공식 발표 전 계산값</span>}
      </h3>
      <p className="leading-relaxed">
        {groups.map((g, i) => (
          <span key={g.start}>
            {i > 0 && <span className="text-text-sub"> · </span>}
            <span className="tabular whitespace-nowrap text-holiday">
              {shortLabel(g.start)}
              {g.end !== g.start && `~${shortLabel(g.end)}`}
            </span>{' '}
            <span className="whitespace-nowrap">{g.label}</span>
          </span>
        ))}
      </p>
    </section>
  );
}
