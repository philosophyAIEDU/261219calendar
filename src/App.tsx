import { useState } from 'react';
import { PlannerProvider, usePlanner } from './state/PlannerContext';
import { UiProvider, useUi } from './state/UiContext';
import { Header } from './components/Header';
import { ToastHost } from './components/Toast';
import { ConfirmDialog } from './components/ConfirmDialog';
import { StorageBanners } from './components/Banners';
import { CategoryFilter } from './components/CategoryFilter';
import { MonthView } from './features/calendar/MonthView';
import { DayPopover } from './features/calendar/DayPopover';
import { LifeMapView } from './features/lifemap/LifeMapView';
import { SidePanel } from './features/sidePanel/SidePanel';
import { EventForm } from './features/events/EventForm';
import { useEventActions } from './features/events/useEventActions';
import { DdayChips } from './features/dday/DdayChips';
import { SearchDialog } from './features/search/SearchDialog';
import { SettingsDialog } from './features/settings/SettingsDialog';
import { ProjectsView } from './features/projects/ProjectsView';
import { VideosView } from './features/videos/VideosView';
import { DoneLogDialog } from './features/sidePanel/DoneLogDialog';
import { useAutoCarryTodos } from './features/sidePanel/useAutoCarryTodos';
import { useKeyboardShortcuts } from './hooks/useKeyboardShortcuts';
import { useMediaQuery } from './hooks/useMediaQuery';
import { useApplyTheme } from './hooks/useTheme';
import { formatKo, toMonthKey } from './utils/date';

export default function App() {
  return (
    <PlannerProvider>
      <UiProvider>
        <Shell />
      </UiProvider>
    </PlannerProvider>
  );
}

function Shell() {
  const { data } = usePlanner();
  const ui = useUi();
  const theme = useApplyTheme(data.settings.theme, data.settings.fontSize);
  const isDesktop = useMediaQuery('(min-width: 1024px)');
  const [mobileTab, setMobileTab] = useState<'calendar' | 'notes'>('calendar');
  const month = toMonthKey(ui.cursor);
  useAutoCarryTodos();

  useKeyboardShortcuts({
    ArrowLeft: () => (ui.view === 'month' || ui.view === 'year') && ui.goPrev(),
    ArrowRight: () => (ui.view === 'month' || ui.view === 'year') && ui.goNext(),
    t: ui.goToday,
    m: () => ui.setView('month'),
    y: () => ui.setView('year'),
    p: () => ui.setView('projects'),
    v: () => ui.setView('videos'),
    n: () => ui.openNewEvent(),
    '/': () => ui.openDialog('search'),
  });

  return (
    <div className="min-h-screen">
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[70] focus:rounded focus:bg-surface focus:px-3 focus:py-2">
        본문으로 건너뛰기
      </a>
      <Header theme={theme} />
      <StorageBanners />
      <main id="main" className="mx-auto max-w-[1920px] px-3 py-3 sm:px-5 print:p-0">
        {(ui.view === 'month' || ui.view === 'year') && (
          <div className="no-print mb-3 flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <DdayChips />
            <CategoryFilter />
          </div>
        )}

        {ui.view === 'year' && <LifeMapView year={Number(ui.cursor.slice(0, 4))} />}

        {ui.view === 'projects' && <ProjectsView />}

        {ui.view === 'videos' && <VideosView />}

        {ui.view === 'month' && (
          <>
            {!isDesktop && (
              <div role="tablist" aria-label="월간 화면" className="no-print mb-3 grid grid-cols-2 rounded-[var(--radius-card)] border border-line bg-surface p-0.5">
                {(['calendar', 'notes'] as const).map((t) => (
                  <button
                    key={t}
                    role="tab"
                    type="button"
                    aria-selected={mobileTab === t}
                    onClick={() => setMobileTab(t)}
                    className={`min-h-11 rounded-[6px] font-medium ${mobileTab === t ? 'bg-accent text-on-accent' : 'text-text'}`}
                  >
                    {t === 'calendar' ? '달력' : '이달의 메모'}
                  </button>
                ))}
              </div>
            )}
            <h2 className="print-only mb-1 text-lg font-bold">{formatKo(ui.cursor, 'yyyy년 M월')}</h2>
            <div className="month-print-layout grid gap-5 lg:grid-cols-[minmax(0,7fr)_minmax(320px,3fr)]">
              <div className={!isDesktop && mobileTab !== 'calendar' ? 'hidden print:block' : ''}>
                <MonthView monthKey={month} weekStartsOn={data.settings.weekStartsOn} />
              </div>
              <div className={!isDesktop && mobileTab !== 'notes' ? 'hidden print:block' : ''}>
                <SidePanel month={month} />
              </div>
            </div>
          </>
        )}
      </main>
      <Overlays />
    </div>
  );
}

function Overlays() {
  const { data, dispatch } = usePlanner();
  const ui = useUi();
  const { deleteOccurrence } = useEventActions();
  const form = ui.eventForm;
  const editing = form?.mode === 'edit' ? data.events.find((e) => e.id === form.occurrence.event.id) : undefined;

  return (
    <>
      {form && (
        <EventForm
          key={form.mode === 'edit' ? form.occurrence.event.id : form.date}
          categories={data.categories}
          initial={editing}
          defaultDate={form.mode === 'new' ? form.date : form.occurrence.start}
          onClose={ui.closeEventForm}
          onSave={(event) => {
            dispatch({ type: 'UPSERT_EVENT', event });
            ui.closeEventForm();
            ui.toast(form.mode === 'edit' ? '일정을 수정했어요.' : '일정을 추가했어요.', { duration: 2500 });
          }}
          onDelete={
            form.mode === 'edit'
              ? async () => {
                  if (await deleteOccurrence(form.occurrence)) ui.closeEventForm();
                }
              : undefined
          }
        />
      )}
      {ui.dayPopover && <DayPopover date={ui.dayPopover} />}
      {ui.dialog === 'search' && <SearchDialog />}
      {ui.dialog === 'settings' && <SettingsDialog />}
      {ui.dialog === 'done' && <DoneLogDialog />}
      {ui.confirmRequest && (
        <ConfirmDialog
          title={ui.confirmRequest.title}
          message={ui.confirmRequest.message}
          choices={ui.confirmRequest.choices}
          onChoose={ui.resolveConfirm}
        />
      )}
      <ToastHost toasts={ui.toasts} onDismiss={ui.dismissToast} />
    </>
  );
}
