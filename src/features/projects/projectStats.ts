import type { DateStr, Project, ProjectTask } from '../../types';
import { diffDays } from '../../utils/date';

/*
 * 프로젝트 진행 상황 계산. "끝맺음"을 돕는 시각 효과(진행 링, 마무리 구간, 멈춤 경고)는
 * 모두 이 값을 기준으로 그린다.
 */
export const FINISH_ZONE = 0.75; // 75% 이상이면 "마무리 구간"
export const STALL_DAYS = 7; // 마지막 활동 후 7일이 지나면 "멈춤"
export const WIP_LIMIT = 3; // 동시에 진행하는 프로젝트 권장 개수

export interface ProjectStats {
  total: number;
  done: number;
  ratio: number; // 0~1
  stagesDone: number;
  stagesTotal: number;
  currentStageIndex: number; // 처음으로 끝나지 않은 단계 (모두 끝났으면 stages.length)
  nextTask?: { stageTitle: string; task: ProjectTask };
  lastActivity?: DateStr;
  daysSinceActivity: number; // 마지막 활동(없으면 시작일)부터 지난 날
  daysLeft?: number; // 마감까지 남은 날 (음수면 지남)
  inFinishZone: boolean;
  stalled: boolean;
  readyToFinish: boolean; // 모든 단계 완료 → "완주 선언" 버튼 강조
}

export function isStageDone(stage: Project['stages'][number]): boolean {
  return stage.tasks.length > 0 ? stage.tasks.every((t) => t.done) : stage.done;
}

/** 날짜별 활동 수(할 일 완료 + 작업 기록) */
export function activityCounts(p: Project): Map<DateStr, number> {
  const m = new Map<DateStr, number>();
  for (const s of p.stages) for (const t of s.tasks) if (t.done && t.doneAt) m.set(t.doneAt, (m.get(t.doneAt) ?? 0) + 1);
  for (const l of p.logs) m.set(l.date, (m.get(l.date) ?? 0) + 1);
  return m;
}

export function getProjectStats(p: Project, today: DateStr): ProjectStats {
  let total = 0;
  let done = 0;
  for (const s of p.stages) {
    if (s.tasks.length === 0) {
      total += 1;
      if (s.done) done += 1;
    } else {
      total += s.tasks.length;
      done += s.tasks.filter((t) => t.done).length;
    }
  }
  const stagesDone = p.stages.filter(isStageDone).length;
  let currentStageIndex = p.stages.findIndex((s) => !isStageDone(s));
  if (currentStageIndex < 0) currentStageIndex = p.stages.length;

  let nextTask: ProjectStats['nextTask'];
  for (const s of p.stages) {
    const t = s.tasks.find((x) => !x.done);
    if (t) {
      nextTask = { stageTitle: s.title, task: t };
      break;
    }
  }

  const acts = [...activityCounts(p).keys()].filter((d) => d <= today).sort();
  const lastActivity = acts.length ? acts[acts.length - 1] : undefined;
  const daysSinceActivity = diffDays(today, lastActivity ?? p.startDate);
  const ratio = total === 0 ? 0 : done / total;
  const isDone = p.status === 'done';

  return {
    total,
    done,
    ratio,
    stagesDone,
    stagesTotal: p.stages.length,
    currentStageIndex,
    nextTask,
    lastActivity,
    daysSinceActivity,
    daysLeft: p.targetDate ? diffDays(p.targetDate, today) : undefined,
    inFinishZone: !isDone && total > 0 && ratio >= FINISH_ZONE,
    stalled: p.status === 'active' && daysSinceActivity >= STALL_DAYS,
    readyToFinish: !isDone && total > 0 && done === total,
  };
}

export const PROJECT_COLORS = ['#3D5A80', '#3FA27A', '#E08A3C', '#8B6BD1', '#D9669B', '#4A7BD0'];

/** 시작할 때 고르는 단계 템플릿 */
export const PROJECT_TEMPLATES: { id: string; label: string; stages: string[] }[] = [
  { id: 'book', label: '책 쓰기', stages: ['기획·목차', '자료 조사', '초고 쓰기', '퇴고', '투고·계약', '교정·출간'] },
  { id: 'app', label: '앱 개발', stages: ['아이디어·기획', '화면 설계', '개발', '테스트', '출시', '피드백 반영'] },
  { id: 'blank', label: '빈 프로젝트', stages: ['시작', '진행', '마무리'] },
];
