import { useState } from 'react';
import { Search } from 'lucide-react';
import { Modal } from '../../components/Modal';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { shortLabel } from '../../utils/date';
import { useSearch, type SearchResult } from './useSearch';

const KIND_LABEL: Record<SearchResult['kind'], string> = { event: '일정', todo: '할 일', goal: '목표', project: '프로젝트', task: '프로젝트 할 일', log: '한 일', video: '영상', principle: '채널 기준' };

export function SearchDialog() {
  const { data } = usePlanner();
  const { closeDialog, goToMonth, openDay, openProject, setView } = useUi();
  const [q, setQ] = useState('');
  const results = useSearch(data, q);

  const go = (r: SearchResult) => {
    closeDialog();
    if (r.projectId) return openProject(r.projectId);
    if (r.kind === 'video' || r.kind === 'principle') return setView('videos');
    if (r.date) {
      goToMonth(r.date);
      if (r.kind === 'event') openDay(r.date);
      return;
    }
    if (r.month) goToMonth(`${r.month}-01`);
  };

  return (
    <Modal title="검색" onClose={closeDialog}>
      <label className="flex items-center gap-2 rounded-[var(--radius-cell)] border border-line px-3">
        <Search size={18} className="text-text-sub" aria-hidden />
        <span className="sr-only">검색어</span>
        <input
          type="search"
          className="min-h-11 flex-1 border-0 bg-transparent focus:outline-none"
          placeholder="일정, 메모, 장소, 할 일, 목표, 프로젝트"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
      </label>
      <p className="sr-only" aria-live="polite">{q ? `${results.length}개 결과` : ''}</p>
      <ul className="mt-3 space-y-1">
        {q && results.length === 0 && <li className="text-text-sub">검색 결과가 없어요.</li>}
        {results.map((r, i) => (
          <li key={i}>
            <button type="button" onClick={() => go(r)} className="flex min-h-11 w-full items-start gap-2 rounded px-2 py-1 text-left hover:bg-hover">
              <span className="mt-0.5 shrink-0 rounded bg-accent-soft px-1.5 text-xs text-accent">{KIND_LABEL[r.kind]}</span>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{r.title}</span>
                {r.detail && <span className="block truncate text-sm text-text-sub">{r.detail}</span>}
              </span>
              <span className="tabular shrink-0 text-sm text-text-sub">{r.date ? shortLabel(r.date) : r.month?.replace('-', '.')}</span>
            </button>
          </li>
        ))}
      </ul>
    </Modal>
  );
}
