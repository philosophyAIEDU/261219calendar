import { useId } from 'react';
import type { ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';

interface SectionProps {
  id: string;
  title: ReactNode;
  extra?: ReactNode;
  children: ReactNode;
  className?: string;
}

/** 접기/펼치기 섹션. 접힘 상태는 settings.collapsedSections에 저장된다. */
export function Section({ id, title, extra, children, className = '' }: SectionProps) {
  const { data, dispatch } = usePlanner();
  const collapsed = data.settings.collapsedSections.includes(id);
  const bodyId = useId();
  return (
    <section className={`rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)] ${className}`}>
      <div className="flex items-center gap-2 pr-2">
        <h2 className="min-w-0 flex-1">
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-controls={bodyId}
            onClick={() => dispatch({ type: 'TOGGLE_SECTION', section: id })}
            className="flex min-h-11 w-full items-center gap-2 px-4 text-left font-semibold"
          >
            <ChevronDown size={18} className={`shrink-0 text-text-sub transition-transform ${collapsed ? '-rotate-90' : ''}`} aria-hidden />
            <span className="min-w-0 truncate">{title}</span>
          </button>
        </h2>
        {extra}
      </div>
      <div id={bodyId} hidden={collapsed} className="px-4 pb-4 print:block">
        {children}
      </div>
    </section>
  );
}
