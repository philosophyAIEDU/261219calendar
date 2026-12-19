import { SHORTCUT_LIST } from '../../hooks/useKeyboardShortcuts';

export function ShortcutList() {
  return (
    <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
      {SHORTCUT_LIST.map((s) => (
        <div key={s.keys} className="contents">
          <dt>
            <kbd className="rounded border border-line bg-bg px-1.5 py-0.5 font-mono text-xs">{s.keys}</kbd>
          </dt>
          <dd>{s.desc}</dd>
        </div>
      ))}
      <dt className="col-span-2 mt-1 text-xs text-text-sub">입력 중이거나 창이 열려 있을 때는 동작하지 않아요. 달력 칸에서는 방향키로 날짜를 옮기고 Enter로 그날을 열어요.</dt>
    </dl>
  );
}
