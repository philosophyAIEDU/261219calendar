import { useMemo } from 'react';
import type { DateStr, MonthKey, Project, ProjectTask, Todo, Video } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { activityCounts } from '../projects/projectStats';

export interface DayTodo {
  todo: Todo;
  month: MonthKey;
}

export interface DayProjectTask {
  project: Project;
  stageId: string;
  task: ProjectTask;
}

export interface DayMarks {
  todos: DayTodo[];
  deadlines: Project[];
  /** 이 날 프로젝트 작업을 한 기록(할 일 완료·작업 기록) */
  activity: { project: Project; count: number }[];
  projectTasksDue: DayProjectTask[];
  /** 날짜 없이 적어 두었다가 이 날 완료한 할 일 */
  doneTodos: DayTodo[];
  /** 이 날 업로드 예정(아직 안 올림)이거나 이 날 올린 영상 */
  videos: Video[];
}

/** 시간이 정해진 할 일을 먼저, 시작 시간순으로. 시간이 없는 할 일은 뒤로. */
export function compareByTime(a?: string, b?: string): number {
  if (a && b) return a.localeCompare(b);
  return a ? -1 : b ? 1 : 0;
}

/** 달력 칸에 붙는 작은 표시들: 할 일 마감 ✓, 프로젝트 마감 🏁, 프로젝트 작업 스탬프 */
export function useDayMarks(): Map<DateStr, DayMarks> {
  const { data } = usePlanner();
  const { monthNotes, projects, videos } = data;
  return useMemo(() => {
    const map = new Map<DateStr, DayMarks>();
    const get = (d: DateStr) => {
      let m = map.get(d);
      if (!m) {
        m = { todos: [], deadlines: [], activity: [], projectTasksDue: [], doneTodos: [], videos: [] };
        map.set(d, m);
      }
      return m;
    };
    for (const [month, note] of Object.entries(monthNotes)) {
      for (const t of note.todos) {
        if (t.dueDate && !t.carriedTo) get(t.dueDate).todos.push({ todo: t, month });
        else if (!t.dueDate && t.done && t.doneAt) get(t.doneAt).doneTodos.push({ todo: t, month });
      }
    }
    for (const p of projects) {
      if (p.targetDate && p.status !== 'done') get(p.targetDate).deadlines.push(p);
      for (const [d, count] of activityCounts(p)) get(d).activity.push({ project: p, count });
      for (const s of p.stages) for (const t of s.tasks) if (t.dueDate) get(t.dueDate).projectTasksDue.push({ project: p, stageId: s.id, task: t });
    }
    for (const v of videos) {
      const d = v.status === 'uploaded' ? v.uploadedAt : v.status === 'idea' ? undefined : v.targetDate;
      if (d) get(d).videos.push(v);
    }
    for (const m of map.values()) {
      m.todos.sort((a, b) => compareByTime(a.todo.startTime, b.todo.startTime));
      m.projectTasksDue.sort((a, b) => compareByTime(a.task.startTime, b.task.startTime));
    }
    return map;
  }, [monthNotes, projects, videos]);
}
