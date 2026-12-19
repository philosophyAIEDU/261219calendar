import { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { IconButton } from '../../components/Button';
import { ETC_CATEGORY_ID } from '../../data/defaultCategories';
import { newId } from '../../utils/id';

export function CategoryEditor() {
  const { data, dispatch } = usePlanner();
  const { confirm } = useUi();
  const [name, setName] = useState('');
  const [color, setColor] = useState('#4A7BD0');
  return (
    <div>
      <ul className="space-y-1">
        {data.categories.map((c) => (
          <li key={c.id} className="flex items-center gap-2">
            <input
              type="color"
              aria-label={`${c.name} 색`}
              className="size-11 shrink-0 cursor-pointer rounded border border-line bg-surface"
              value={c.color}
              onChange={(e) => dispatch({ type: 'UPSERT_CATEGORY', category: { ...c, color: e.target.value } })}
            />
            <input
              aria-label="카테고리 이름"
              className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2"
              value={c.name}
              maxLength={12}
              onChange={(e) => dispatch({ type: 'UPSERT_CATEGORY', category: { ...c, name: e.target.value } })}
            />
            {c.id !== ETC_CATEGORY_ID ? (
              <IconButton
                label={`${c.name} 삭제`}
                onClick={async () => {
                  const ok = await confirm('카테고리 삭제', `"${c.name}" 카테고리를 삭제할까요?\n이 카테고리의 일정은 "기타"로 옮겨져요.`, [{ value: 'yes', label: '삭제', variant: 'danger' }]);
                  if (ok) dispatch({ type: 'DELETE_CATEGORY', id: c.id });
                }}
              >
                <Trash2 size={16} className="text-text-sub" aria-hidden />
              </IconButton>
            ) : (
              <span className="w-11 text-center text-xs text-text-sub">기본</span>
            )}
          </li>
        ))}
      </ul>
      <form
        className="mt-2 flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          dispatch({ type: 'UPSERT_CATEGORY', category: { id: newId('cat'), name: name.trim(), color } });
          setName('');
        }}
      >
        <input type="color" aria-label="새 카테고리 색" className="size-11 shrink-0 rounded border border-line" value={color} onChange={(e) => setColor(e.target.value)} />
        <input aria-label="새 카테고리 이름" placeholder="새 카테고리" className="min-h-11 min-w-0 flex-1 rounded-[var(--radius-cell)] border border-line bg-surface px-2" value={name} maxLength={12} onChange={(e) => setName(e.target.value)} />
        <IconButton label="카테고리 추가" type="submit"><Plus size={18} aria-hidden /></IconButton>
      </form>
    </div>
  );
}
