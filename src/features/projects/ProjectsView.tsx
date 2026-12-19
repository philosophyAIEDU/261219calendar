import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Flag, Plus } from 'lucide-react';
import type { Project } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { Button } from '../../components/Button';
import { Modal } from '../../components/Modal';
import { diffDays, formatKo, todayStr } from '../../utils/date';
import { getProjectStats, WIP_LIMIT } from './projectStats';
import { ProjectCard } from './ProjectCard';
import { ProjectForm } from './ProjectForm';

/**
 * 프로젝트 보기. 정렬은 "끝에 가까운 것 먼저"(완주 선언 대기 → 마무리 구간 → 마감 임박)로 해서
 * 새로 벌이기보다 마무리에 눈이 가도록 한다.
 */
export function ProjectsView() {
  const { data, dispatch } = usePlanner();
  const { focusProjectId } = useUi();
  const today = todayStr();
  const [form, setForm] = useState<{ mode: 'new' } | { mode: 'edit'; project: Project } | null>(null);
  const [celebrate, setCelebrate] = useState<Project | null>(null);
  const [expanded, setExpanded] = useState<string | null>(focusProjectId);
  useEffect(() => {
    if (focusProjectId) setExpanded(focusProjectId);
  }, [focusProjectId]);
  const currentExpanded = expanded;

  const { active, paused, done } = useMemo(() => {
    const withStats = data.projects.map((p) => ({ p, s: getProjectStats(p, today) }));
    const score = ({ s }: (typeof withStats)[number]) =>
      (s.readyToFinish ? 1000 : 0) + (s.inFinishZone ? 500 : 0) + s.ratio * 100 - (s.daysLeft ?? 9999) / 100;
    return {
      active: withStats.filter((x) => x.p.status === 'active').sort((a, b) => score(b) - score(a)),
      paused: withStats.filter((x) => x.p.status === 'paused'),
      done: withStats.filter((x) => x.p.status === 'done').sort((a, b) => (b.p.doneAt ?? '').localeCompare(a.p.doneAt ?? '')),
    };
  }, [data.projects, today]);

  const finish = (p: Project) => {
    dispatch({ type: 'PATCH_PROJECT', id: p.id, patch: { status: 'done', doneAt: today } });
    setCelebrate({ ...p, status: 'done', doneAt: today });
  };

  const card = (p: Project) => (
    <ProjectCard
      key={p.id}
      project={p}
      expanded={currentExpanded === p.id}
      onToggle={() => setExpanded(currentExpanded === p.id ? null : p.id)}
      onEdit={() => setForm({ mode: 'edit', project: p })}
      onFinish={() => finish(p)}
    />
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">프로젝트</h2>
          <p className="text-sm text-text-sub">시작한 일을 결승선까지. 단계 → 할 일 → 한 일 기록으로 관리해요.</p>
        </div>
        <Button variant="primary" onClick={() => setForm({ mode: 'new' })}>
          <Plus size={18} aria-hidden /> 새 프로젝트
        </Button>
      </div>

      {active.length > WIP_LIMIT && (
        <p role="note" className="flex items-start gap-2 rounded-[var(--radius-card)] border border-warn/40 bg-warn/10 p-3 text-sm">
          <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden />
          <span>
            동시에 <strong>{active.length}개</strong>를 진행 중이에요. {WIP_LIMIT}개 이하로 줄이면 하나씩 끝내기 쉬워져요 — 덜 급한 것은 <strong>잠시 멈춤</strong>으로 바꿔 보세요.
          </span>
        </p>
      )}

      {data.projects.length === 0 && (
        <div className="rounded-[var(--radius-card)] border border-dashed border-line p-8 text-center text-text-sub">
          <Flag size={32} className="mx-auto mb-2" aria-hidden />
          <p>책 쓰기, 앱 개발처럼 오래 걸리는 일을 프로젝트로 만들어 보세요.</p>
          <p className="text-sm">단계별 진행 링과 결승선 깃발이 끝까지 가도록 도와줘요.</p>
        </div>
      )}

      {active.length > 0 && (
        <section aria-labelledby="pj-active" className="space-y-3">
          <h3 id="pj-active" className="font-semibold text-text-sub">진행 중 ({active.length})</h3>
          {active.map(({ p }) => card(p))}
        </section>
      )}
      {paused.length > 0 && (
        <section aria-labelledby="pj-paused" className="space-y-3">
          <h3 id="pj-paused" className="font-semibold text-text-sub">잠시 멈춤 ({paused.length})</h3>
          {paused.map(({ p }) => card(p))}
        </section>
      )}
      {done.length > 0 && (
        <section aria-labelledby="pj-done" className="space-y-3">
          <h3 id="pj-done" className="font-semibold text-text-sub">🏁 완주한 프로젝트 ({done.length})</h3>
          <ul className="flex flex-wrap gap-3">
            {done.map(({ p }) => (
              <li key={p.id}>
                <button
                  type="button"
                  onClick={() => setExpanded(currentExpanded === p.id ? null : p.id)}
                  className="flex min-h-11 items-center gap-3 rounded-[var(--radius-card)] border border-done/40 bg-surface px-4 py-2 text-left shadow-[var(--shadow-card)] hover:bg-hover"
                >
                  <FinishStamp />
                  <span>
                    <strong className="block">{p.name}</strong>
                    <span className="text-xs text-text-sub">
                      {p.doneAt && `${formatKo(p.doneAt, 'yyyy.M.d')} 완주 · ${diffDays(p.doneAt, p.startDate) + 1}일 걸림`}
                    </span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
          {done.filter(({ p }) => p.id === currentExpanded).map(({ p }) => card(p))}
        </section>
      )}

      {form && (
        <ProjectForm
          initial={form.mode === 'edit' ? form.project : undefined}
          activeCount={active.length}
          nearlyDone={active.filter((x) => x.s.inFinishZone || x.s.readyToFinish).map((x) => x.p.name)}
          onClose={() => setForm(null)}
          onSave={(p) => {
            dispatch(form.mode === 'edit' ? { type: 'PATCH_PROJECT', id: p.id, patch: p } : { type: 'UPSERT_PROJECT', project: p });
            if (form.mode === 'new') setExpanded(p.id);
            setForm(null);
          }}
        />
      )}
      {celebrate && <CelebrateDialog project={celebrate} onClose={() => setCelebrate(null)} />}
    </div>
  );
}

function FinishStamp({ size = 40 }: { size?: number }) {
  return (
    <span
      className="inline-flex shrink-0 -rotate-12 items-center justify-center rounded-full border-2 border-done font-extrabold text-done"
      style={{ width: size, height: size, fontSize: Math.max(11, size / 3.6), borderWidth: size > 60 ? 4 : 2 }}
      aria-hidden
    >
      완주
    </span>
  );
}

function CelebrateDialog({ project, onClose }: { project: Project; onClose: () => void }) {
  const days = project.doneAt ? diffDays(project.doneAt, project.startDate) + 1 : 0;
  const tasks = project.stages.reduce((n, s) => n + s.tasks.filter((t) => t.done).length, 0);
  return (
    <Modal title="결승선 통과!" onClose={onClose} size="sm" footer={<Button variant="primary" onClick={onClose} data-autofocus>고마워요</Button>}>
      <div className="flex flex-col items-center gap-3 py-2 text-center">
        <FinishStamp size={88} />
        <p className="text-lg font-bold">{project.name}</p>
        <p className="text-text-sub">
          {days}일 동안 할 일 {tasks}개와 기록 {project.logs.length}건을 쌓아 끝까지 왔어요.
          <br />
          시작보다 어려운 끝맺음을 해냈어요.
        </p>
        {project.why && <p className="rounded-[var(--radius-cell)] bg-accent-soft px-3 py-2 text-sm">“{project.why}”</p>}
      </div>
    </Modal>
  );
}
