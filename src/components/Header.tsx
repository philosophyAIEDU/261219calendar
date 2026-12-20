import { CalendarDays, Check, ChevronLeft, ChevronRight, Loader2, Moon, Printer, Search, Settings, Sun, TriangleAlert } from 'lucide-react';
import { usePlanner } from '../state/PlannerContext';
import { useUi } from '../state/UiContext';
import { formatKo } from '../utils/date';
import { Button, IconButton } from './Button';
import { ViewToggle } from './ViewToggle';
import type { ResolvedTheme } from '../hooks/useTheme';

export function Header({ theme }: { theme: ResolvedTheme }) {
  const { saveState, dispatch } = usePlanner();
  const ui = useUi();
  const title =
    ui.view === 'year' ? `${ui.cursor.slice(0, 4)}년` : ui.view === 'month' ? formatKo(ui.cursor, 'yyyy년 M월') : ui.view === 'videos' ? '영상' : '프로젝트';

  return (
    <header className="no-print sticky top-0 z-30 border-b border-line bg-bg/95 backdrop-blur">
      <div className="mx-auto flex max-w-[1920px] flex-wrap items-center gap-x-2 gap-y-1 px-3 py-2 sm:px-5">
        <div className="flex items-center gap-1.5 font-bold text-accent">
          <CalendarDays size={22} aria-hidden />
          <span className="hidden sm:inline">나만의 플래너</span>
        </div>
        {(ui.view === 'month' || ui.view === 'year') && (
          <div className="flex items-center">
            <IconButton label={ui.view === 'year' ? '이전 해' : '이전 달'} onClick={ui.goPrev}>
              <ChevronLeft size={20} aria-hidden />
            </IconButton>
            <IconButton label={ui.view === 'year' ? '다음 해' : '다음 달'} onClick={ui.goNext}>
              <ChevronRight size={20} aria-hidden />
            </IconButton>
            <Button variant="secondary" onClick={ui.goToday} className="ml-1 px-3">
              오늘
            </Button>
          </div>
        )}
        <h1 className="tabular min-w-0 px-2 text-xl font-bold sm:text-2xl" aria-live="polite">
          {title}
        </h1>
        <span className="text-xs text-text-sub" aria-live="polite">
          {saveState.status === 'saving' && (
            <span className="inline-flex items-center gap-1"><Loader2 size={12} className="animate-spin" aria-hidden />저장 중</span>
          )}
          {saveState.status === 'saved' && (
            <span className="inline-flex items-center gap-1"><Check size={12} aria-hidden />저장됨</span>
          )}
          {saveState.status === 'error' && (
            <span className="inline-flex items-center gap-1 font-semibold text-holiday"><TriangleAlert size={12} aria-hidden />저장 실패</span>
          )}
        </span>
        <div className="ml-auto flex items-center gap-1">
          <ViewToggle value={ui.view} onChange={ui.setView} />
          <IconButton label="검색 (/)" onClick={() => ui.openDialog('search')}>
            <Search size={20} aria-hidden />
          </IconButton>
          <IconButton
            label={theme === 'dark' ? '밝은 화면으로' : '눈 보호(어두운 화면)로'}
            onClick={() => dispatch({ type: 'SET_SETTINGS', patch: { theme: theme === 'dark' ? 'light' : 'dark' } })}
          >
            {theme === 'dark' ? <Sun size={20} aria-hidden /> : <Moon size={20} aria-hidden />}
          </IconButton>
          {(ui.view === 'month' || ui.view === 'year') && (
            <span className="hidden sm:contents">
              <IconButton label="인쇄" onClick={() => window.print()}>
                <Printer size={20} aria-hidden />
              </IconButton>
            </span>
          )}
          <IconButton label="설정" onClick={() => ui.openDialog('settings')}>
            <Settings size={20} aria-hidden />
          </IconButton>
        </div>
      </div>
    </header>
  );
}
