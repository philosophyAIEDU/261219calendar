import { usePlanner } from '../state/PlannerContext';

/** 달력에 보일 카테고리 켜고 끄기 */
export function CategoryFilter() {
  const { data, dispatch } = usePlanner();
  const hidden = new Set(data.settings.hiddenCategoryIds);
  return (
    <div role="group" aria-label="카테고리 필터" className="no-print flex gap-1.5 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible sm:pb-0">
      {data.categories.map((c) => {
        const on = !hidden.has(c.id);
        return (
          <button
            key={c.id}
            type="button"
            aria-pressed={on}
            onClick={() => {
              const next = new Set(hidden);
              if (on) next.add(c.id);
              else next.delete(c.id);
              dispatch({ type: 'SET_SETTINGS', patch: { hiddenCategoryIds: [...next] } });
            }}
            className={`flex min-h-9 shrink-0 items-center gap-1.5 rounded-full border px-2.5 text-xs ${on ? 'border-line bg-surface text-text' : 'border-dashed border-line bg-transparent text-text-sub line-through'}`}
          >
            <span className="size-2.5 rounded-full" style={{ background: on ? c.color : 'transparent', border: `2px solid ${c.color}` }} aria-hidden />
            {c.name}
          </button>
        );
      })}
    </div>
  );
}
