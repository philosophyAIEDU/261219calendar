import { useEffect, useRef } from 'react';
import { ChevronDown, Flag, Pause, Play, Settings2, Trash2 } from 'lucide-react';
import type { Project } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { Button, IconButton } from '../../components/Button';
import { todayStr } from '../../utils/date';
import { activityCounts, getProjectStats } from './projectStats';
import { ActivityGrass, PaceBar, ProgressRing, ProjectBadges, StageStepper } from './ProjectVisuals';
import { ProjectDetail } from './ProjectDetail';

interface ProjectCardProps {
  project: Project;
  expanded: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onFinish: () => void;
}

export function ProjectCard({ project, expanded, onToggle, onEdit, onFinish }: ProjectCardProps) {
  const { dispatch } = usePlanner();
  const { confirm, toast } = useUi();
  const today = todayStr();
  const stats = getProjectStats(project, today);
  const ref = useRef<HTMLElement>(null);
  const isDone = project.status === 'done';

  useEffect(() => {
    if (expanded) ref.current?.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' });
  }, [expanded]);

  const remove = async () => {
    const ok = await confirm('프로젝트 삭제', `"${project.name}" 프로젝트와 모든 기록을 삭제할까요?`, [{ value: 'yes', label: '삭제', variant: 'danger' }]);
    if (!ok) return;
    dispatch({ type: 'DELETE_PROJECT', id: project.id });
    toast('프로젝트를 삭제했어요.', { onAction: () => dispatch({ type: 'UPSERT_PROJECT', project }) });
  };

  return (
    <article
      ref={ref}
      aria-labelledby={`pj-${project.id}`}
      className={`rounded-[var(--radius-card)] border bg-surface shadow-[var(--shadow-card)] ${
        stats.readyToFinish ? 'border-done border-2' : stats.inFinishZone ? 'border-accent' : 'border-line'
      }`}
      style={{ borderTopWidth: 4, borderTopColor: project.color }}
    >
      <div className="flex flex-wrap items-start gap-4 p-4">
        <ProgressRing ratio={isDone ? 1 : stats.ratio} color={project.color} done={isDone} label={project.name} />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 id={`pj-${project.id}`} className="text-lg font-bold">{project.name}</h3>
            <ProjectBadges project={project} stats={stats} />
          </div>
          {project.why && <p className="text-sm text-text-sub">“{project.why}”</p>}
          {!isDone && stats.total > 0 && (
            <p className="text-sm">
              할 일 {stats.total}개 중 <strong>{stats.done}개</strong> 완료 ·{' '}
              {stats.readyToFinish ? <strong className="text-done">결승선 도착!</strong> : <>결승선까지 <strong>{stats.total - stats.done}개</strong></>}
            </p>
          )}
          <StageStepper project={project} stats={stats} />
          {!isDone && (
            <div className="flex flex-wrap items-center gap-2 text-sm">
              {stats.nextTask ? (
                <>
                  <span className="font-semibold">다음 한 걸음:</span>
                  <label className="flex min-h-11 items-center gap-2 rounded-[var(--radius-cell)] bg-accent-soft px-3">
                    <input
                      type="checkbox"
                      className="size-5"
                      checked={false}
                      onChange={() => {
                        const s = project.stages.find((st) => st.tasks.some((t) => t.id === stats.nextTask!.task.id))!;
                        dispatch({ type: 'TOGGLE_TASK', projectId: project.id, stageId: s.id, taskId: stats.nextTask!.task.id, today });
                        toast(`✓ "${stats.nextTask!.task.text}" 해냈어요!`);
                      }}
                    />
                    <span>
                      {stats.nextTask.task.text} <span className="text-xs text-text-sub">({stats.nextTask.stageTitle})</span>
                    </span>
                  </label>
                </>
              ) : stats.readyToFinish ? null : (
                <span className="text-text-sub">다음 할 일을 적어 두면 다시 시작하기 쉬워요. 펼쳐서 할 일을 추가해 보세요.</span>
              )}
              {stats.stalled && stats.nextTask && <span className="text-xs text-warn">딱 5분만 해 볼까요?</span>}
            </div>
          )}
          <div className="flex flex-wrap items-end gap-x-8 gap-y-3">
            <ActivityGrass counts={activityCounts(project)} color={project.color} />
            <div className="min-w-56 flex-1">
              <PaceBar project={project} stats={stats} today={today} />
            </div>
          </div>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1">
          {!isDone && stats.readyToFinish && (
            <Button variant="primary" onClick={onFinish} className="bg-done text-surface">
              <Flag size={16} aria-hidden /> 완주 선언
            </Button>
          )}
          <div className="flex">
            {!isDone && (
              <IconButton
                label={project.status === 'paused' ? '다시 진행' : '잠시 멈춤'}
                onClick={() => dispatch({ type: 'PATCH_PROJECT', id: project.id, patch: { status: project.status === 'paused' ? 'active' : 'paused' } })}
              >
                {project.status === 'paused' ? <Play size={18} aria-hidden /> : <Pause size={18} aria-hidden />}
              </IconButton>
            )}
            <IconButton label="프로젝트 설정" onClick={onEdit}>
              <Settings2 size={18} aria-hidden />
            </IconButton>
            <IconButton label="프로젝트 삭제" onClick={remove}>
              <Trash2 size={18} className="text-text-sub" aria-hidden />
            </IconButton>
          </div>
        </div>
      </div>
      <button
        type="button"
        aria-expanded={expanded}
        onClick={onToggle}
        className="flex min-h-11 w-full items-center justify-center gap-1 border-t border-line text-sm font-medium text-accent hover:bg-hover"
      >
        <ChevronDown size={16} className={expanded ? 'rotate-180' : ''} aria-hidden />
        {expanded ? '접기' : `할 일·한 일 보기 (${stats.done}/${stats.total})`}
      </button>
      {expanded && (
        <div className="border-t border-line p-4">
          <ProjectDetail project={project} />
          {isDone && (
            <div className="mt-4 text-right">
              <Button onClick={() => dispatch({ type: 'PATCH_PROJECT', id: project.id, patch: { status: 'active', doneAt: undefined } })}>완주 취소하고 다시 진행</Button>
            </div>
          )}
        </div>
      )}
    </article>
  );
}
