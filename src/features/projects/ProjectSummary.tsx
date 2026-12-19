import { useMemo } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { todayStr } from '../../utils/date';
import { Section } from '../sidePanel/Section';
import { getProjectStats } from './projectStats';
import { ProgressRing, ProjectBadges, StageStepper } from './ProjectVisuals';

/** 사이드 패널용: 진행 중인 프로젝트를 링·단계·다음 한 걸음으로 짧게 */
export function ProjectSummary() {
  const { data } = usePlanner();
  const { openProject, setView } = useUi();
  const today = todayStr();
  const items = useMemo(
    () =>
      data.projects
        .filter((p) => p.status === 'active')
        .map((p) => ({ p, s: getProjectStats(p, today) }))
        .sort((a, b) => Number(b.s.readyToFinish) - Number(a.s.readyToFinish) || b.s.ratio - a.s.ratio),
    [data.projects, today],
  );

  return (
    <Section id="projects" title="🚀 진행 중인 프로젝트" extra={<span className="text-sm text-text-sub">{items.length}</span>}>
      {items.length === 0 ? (
        <button type="button" className="min-h-11 text-sm text-accent underline" onClick={() => setView('projects')}>
          책 쓰기·앱 개발 같은 큰 일을 프로젝트로 관리해 보세요 →
        </button>
      ) : (
        <ul className="space-y-2">
          {items.map(({ p, s }) => (
            <li key={p.id}>
              <button type="button" onClick={() => openProject(p.id)} className="flex w-full items-start gap-3 rounded-[var(--radius-cell)] p-1 text-left hover:bg-hover">
                <ProgressRing ratio={s.ratio} color={p.color} size={44} label={p.name} />
                <span className="min-w-0 flex-1 space-y-1">
                  <span className="block truncate font-semibold">{p.name}</span>
                  <StageStepper project={p} stats={s} compact />
                  <ProjectBadges project={p} stats={s} />
                  {s.nextTask && <span className="block truncate text-xs text-text-sub">다음: {s.nextTask.task.text}</span>}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </Section>
  );
}
