import type { ViewMode } from '../types';

const OPTIONS: { v: ViewMode; label: string; key: string }[] = [
  { v: 'month', label: '월간', key: 'M' },
  { v: 'year', label: '연간', key: 'Y' },
  { v: 'projects', label: '프로젝트', key: 'P' },
  { v: 'videos', label: '영상', key: 'V' },
];

export function ViewToggle({ value, onChange }: { value: ViewMode; onChange: (v: ViewMode) => void }) {
  return (
    <div role="group" aria-label="보기 전환" className="inline-flex rounded-[var(--radius-card)] border border-line bg-surface p-0.5">
      {OPTIONS.map((o) => (
        <button
          key={o.v}
          type="button"
          aria-pressed={value === o.v}
          title={`${o.label} 보기 (${o.key})`}
          onClick={() => onChange(o.v)}
          className={`min-h-10 rounded-[6px] px-2.5 text-sm font-medium whitespace-nowrap sm:px-3 ${value === o.v ? 'bg-accent text-on-accent' : 'text-text hover:bg-hover'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
