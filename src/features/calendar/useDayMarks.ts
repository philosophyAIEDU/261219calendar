import { useMemo } from 'react';
import type { DateStr, Project, Todo } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { activityCounts } from '../projects/projectStats';

export interface DayMarks {
  todos: Todo[];
  deadlines: Project[];
  /** 이 날 프로젝트 작업을 한 기록(할 일 완료·작업 기록) */
  activity: { project: Project; count: number }[];
  projectTasksDue: { project: Project; text: string; done: boolean }[];
}

/** 달력 칸에 붙는 작은 표시들: 할 일 마감 ✓, 프로젝트 마감 🏁, 프로젝트 작업 스탬프 */
export function useDayMarks(): Map<DateStr, DayMarks> {
  const { data } = usePlanner();
  const { monthNotes, projects } = data;
  return useMemo(() => {
    const map = new Map<DateStr, DayMarks>();
    const get = (d: DateStr) => {
      let m = map.get(d);
      if (!m) {
        m = { todos: [], deadlines: [], activity: [], projectTasksDue: [] };
        map.set(d, m);
      }
      return m;
    };
    for (const note of Object.values(monthNotes)) {
      for (const t of note.todos) if (t.dueDate && !t.carriedTo) get(t.dueDate).todos.push(t);
    }
    for (const p of projects) {
      if (p.targetDate && p.status !== 'done') get(p.targetDate).deadlines.push(p);
      for (const [d, count] of activityCounts(p)) get(d).activity.push({ project: p, count });
      for (const s of p.stages) for (const t of s.tasks) if (t.dueDate) get(t.dueDate).projectTasksDue.push({ project: p, text: t.text, done: t.done });
    }
    return map;
  }, [monthNotes, projects]);
}
