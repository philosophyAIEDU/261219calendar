import type { MonthKey, MonthNote, PlannerData, Project, ProjectStage, Todo } from '../types';
import type { PlannerAction } from './actions';
import { emptyMonthNote, emptyYearNote } from '../storage/defaults';
import { ETC_CATEGORY_ID, DEFAULT_CATEGORIES } from '../data/defaultCategories';
import { addDaysStr, diffDays, nextMonthKey } from '../utils/date';

function updateMonth(state: PlannerData, month: MonthKey, fn: (n: MonthNote) => MonthNote): PlannerData {
  const current = state.monthNotes[month] ?? emptyMonthNote();
  return { ...state, monthNotes: { ...state.monthNotes, [month]: fn(current) } };
}

function updateProject(state: PlannerData, id: string, fn: (p: Project) => Project): PlannerData {
  return {
    ...state,
    projects: state.projects.map((p) => (p.id === id ? { ...fn(p), updatedAt: new Date().toISOString() } : p)),
  };
}

function updateStage(p: Project, stageId: string, fn: (s: ProjectStage) => ProjectStage): Project {
  return { ...p, stages: p.stages.map((s) => (s.id === stageId ? fn(s) : s)) };
}

const sortTodos = (todos: Todo[]) => [...todos].sort((a, b) => a.order - b.order);
const renumber = (todos: Todo[]) => todos.map((t, i) => ({ ...t, order: i }));

/** 넘길 수 있는 할 일: 미완료이면서 아직 넘기지 않은 것 */
export const isCarryable = (t: Todo) => !t.done && !t.carriedTo;

/** 지난 달들 중 이번 달로 자동으로 넘어갈 할 일 수 */
export function countCarryable(state: PlannerData, currentMonth: MonthKey): number {
  return Object.entries(state.monthNotes)
    .filter(([m]) => m < currentMonth)
    .reduce((sum, [, n]) => sum + n.todos.filter(isCarryable).length, 0);
}

/*
 * 미완료이면서 아직 넘기지 않은 할 일을 target 달로 "복사"하고, 원래 달에는 넘김 표시를 남긴다.
 * 내용(장소·할 내용·준비물·메모·날짜·시간)은 그대로 옮기고, 처음 적은 달을 carriedFrom으로 기억한다.
 */
function carryTodos(state: PlannerData, sources: MonthKey[], target: MonthKey, makeId: () => string): PlannerData {
  let s = state;
  const moved: Todo[] = [];
  for (const month of sources) {
    if (month === target) continue;
    const note = s.monthNotes[month];
    if (!note) continue;
    const toCarry = sortTodos(note.todos).filter(isCarryable);
    if (toCarry.length === 0) continue;
    const ids = new Set(toCarry.map((t) => t.id));
    s = updateMonth(s, month, (n) => ({ ...n, todos: n.todos.map((t) => (ids.has(t.id) ? { ...t, carriedTo: target } : t)) }));
    for (const t of toCarry) {
      moved.push({ ...t, id: makeId(), carriedTo: undefined, carriedFrom: t.carriedFrom ?? month, doneAt: undefined, prep: t.prep?.map((p) => ({ ...p })) });
    }
  }
  if (moved.length === 0) return state;
  return updateMonth(s, target, (n) => ({ ...n, todos: [...n.todos, ...moved.map((t, i) => ({ ...t, order: n.todos.length + i }))] }));
}

function swap<T>(arr: T[], i: number, j: number): T[] {
  if (i < 0 || j < 0 || i >= arr.length || j >= arr.length) return arr;
  const copy = [...arr];
  [copy[i], copy[j]] = [copy[j], copy[i]];
  return copy;
}

export function plannerReducer(state: PlannerData, action: PlannerAction): PlannerData {
  switch (action.type) {
    case 'REPLACE_ALL':
      return action.data;

    case 'UPSERT_EVENT': {
      const exists = state.events.some((e) => e.id === action.event.id);
      return {
        ...state,
        events: exists
          ? state.events.map((e) => (e.id === action.event.id ? action.event : e))
          : [...state.events, action.event],
      };
    }
    case 'DELETE_EVENT':
      return { ...state, events: state.events.filter((e) => e.id !== action.id) };
    case 'DELETE_OCCURRENCE':
      // "이 일정만 삭제": 원본은 두고 해당 회차 날짜를 예외 목록에 넣는다.
      return {
        ...state,
        events: state.events.map((e) =>
          e.id === action.id ? { ...e, exceptions: [...new Set([...(e.exceptions ?? []), action.date])] } : e,
        ),
      };
    case 'DELETE_FUTURE': {
      // "이후 모든 일정 삭제": 반복 종료일을 그 회차 전날로 당긴다. 첫 회차부터면 전체 삭제.
      const target = state.events.find((e) => e.id === action.id);
      if (!target) return state;
      if (action.fromDate <= target.startDate) return plannerReducer(state, { type: 'DELETE_EVENT', id: action.id });
      return {
        ...state,
        events: state.events.map((e) =>
          e.id === action.id ? { ...e, repeatUntil: addDaysStr(action.fromDate, -1) } : e,
        ),
      };
    }
    case 'MOVE_EVENT':
      return {
        ...state,
        events: state.events.map((e) => {
          if (e.id !== action.id) return e;
          const len = diffDays(e.endDate, e.startDate);
          return { ...e, startDate: action.newStart, endDate: addDaysStr(action.newStart, len), updatedAt: new Date().toISOString() };
        }),
      };

    case 'UPSERT_CATEGORY': {
      const exists = state.categories.some((c) => c.id === action.category.id);
      return {
        ...state,
        categories: exists
          ? state.categories.map((c) => (c.id === action.category.id ? action.category : c))
          : [...state.categories, action.category],
      };
    }
    case 'DELETE_CATEGORY': {
      if (action.id === ETC_CATEGORY_ID) return state;
      // "기타" 카테고리가 지워져 있었다면 되살린 뒤 일정을 옮긴다.
      const etc = DEFAULT_CATEGORIES.find((c) => c.id === ETC_CATEGORY_ID)!;
      const categories = state.categories.filter((c) => c.id !== action.id);
      if (!categories.some((c) => c.id === ETC_CATEGORY_ID)) categories.push({ ...etc });
      return {
        ...state,
        categories,
        events: state.events.map((e) => (e.categoryId === action.id ? { ...e, categoryId: ETC_CATEGORY_ID } : e)),
        settings: {
          ...state.settings,
          hiddenCategoryIds: state.settings.hiddenCategoryIds.filter((id) => id !== action.id),
        },
      };
    }

    case 'SET_SETTINGS':
      return { ...state, settings: { ...state.settings, ...action.patch } };
    case 'TOGGLE_SECTION': {
      const set = new Set(state.settings.collapsedSections);
      if (set.has(action.section)) set.delete(action.section);
      else set.add(action.section);
      return { ...state, settings: { ...state.settings, collapsedSections: [...set] } };
    }

    case 'ADD_GOAL':
      return updateMonth(state, action.month, (n) =>
        n.goals.length >= 5 ? n : { ...n, goals: [...n.goals, action.goal] },
      );
    case 'UPDATE_GOAL':
      return updateMonth(state, action.month, (n) => ({
        ...n,
        goals: n.goals.map((g) => (g.id === action.id ? { ...g, ...action.patch } : g)),
      }));
    case 'DELETE_GOAL':
      return updateMonth(state, action.month, (n) => ({ ...n, goals: n.goals.filter((g) => g.id !== action.id) }));

    case 'ADD_TODO':
      return updateMonth(state, action.month, (n) => ({
        ...n,
        todos: [...n.todos, { ...action.todo, order: n.todos.length }],
      }));
    case 'UPDATE_TODO':
      return updateMonth(state, action.month, (n) => ({
        ...n,
        todos: n.todos.map((t) => (t.id === action.id ? { ...t, ...action.patch } : t)),
      }));
    case 'DELETE_TODO':
      return updateMonth(state, action.month, (n) => ({
        ...n,
        todos: renumber(sortTodos(n.todos.filter((t) => t.id !== action.id))),
      }));
    case 'MOVE_TODO':
      return updateMonth(state, action.month, (n) => {
        const sorted = sortTodos(n.todos);
        const i = sorted.findIndex((t) => t.id === action.id);
        return { ...n, todos: renumber(swap(sorted, i, i + action.direction)) };
      });
    case 'REORDER_TODO':
      return updateMonth(state, action.month, (n) => {
        const sorted = sortTodos(n.todos);
        const from = sorted.findIndex((t) => t.id === action.fromId);
        const to = sorted.findIndex((t) => t.id === action.toId);
        if (from < 0 || to < 0 || from === to) return n;
        const [moved] = sorted.splice(from, 1);
        sorted.splice(to, 0, moved);
        return { ...n, todos: renumber(sorted) };
      });
    case 'CARRY_OVER_TODOS':
      return carryTodos(state, [action.month], nextMonthKey(action.month), action.makeId);
    case 'AUTO_CARRY_TODOS': {
      const past = Object.keys(state.monthNotes).filter((m) => m < action.currentMonth).sort();
      return carryTodos(state, past, action.currentMonth, action.makeId);
    }
    case 'SET_TODO_DONE':
      return updateMonth(state, action.month, (n) => ({
        ...n,
        todos: n.todos.map((t) =>
          t.id !== action.id ? t : { ...t, done: action.done, doneAt: action.done ? (t.done ? t.doneAt : action.today) : undefined },
        ),
      }));
    case 'SET_MONTH_TEXT':
      return updateMonth(state, action.month, (n) => ({ ...n, [action.field]: action.value }));
    case 'SET_YEAR_NOTE': {
      const cur = state.yearNotes[action.year] ?? emptyYearNote();
      return { ...state, yearNotes: { ...state.yearNotes, [action.year]: { ...cur, ...action.patch } } };
    }

    case 'ADD_CUSTOM_HOLIDAY':
      return { ...state, customHolidays: [...state.customHolidays, action.holiday] };
    case 'DELETE_CUSTOM_HOLIDAY':
      return {
        ...state,
        customHolidays: state.customHolidays.filter((h) => !(h.date === action.date && h.name === action.name)),
      };

    case 'UPSERT_PROJECT': {
      const exists = state.projects.some((p) => p.id === action.project.id);
      return {
        ...state,
        projects: exists
          ? state.projects.map((p) => (p.id === action.project.id ? action.project : p))
          : [...state.projects, action.project],
      };
    }
    case 'PATCH_PROJECT':
      return updateProject(state, action.id, (p) => ({ ...p, ...action.patch }));
    case 'DELETE_PROJECT':
      return { ...state, projects: state.projects.filter((p) => p.id !== action.id) };
    case 'ADD_STAGE':
      return updateProject(state, action.projectId, (p) => ({ ...p, stages: [...p.stages, action.stage] }));
    case 'UPDATE_STAGE':
      return updateProject(state, action.projectId, (p) => updateStage(p, action.stageId, (s) => ({ ...s, ...action.patch })));
    case 'DELETE_STAGE':
      return updateProject(state, action.projectId, (p) => ({ ...p, stages: p.stages.filter((s) => s.id !== action.stageId) }));
    case 'MOVE_STAGE':
      return updateProject(state, action.projectId, (p) => {
        const i = p.stages.findIndex((s) => s.id === action.stageId);
        return { ...p, stages: swap(p.stages, i, i + action.direction) };
      });
    case 'ADD_TASK':
      return updateProject(state, action.projectId, (p) =>
        updateStage(p, action.stageId, (s) => ({ ...s, tasks: [...s.tasks, action.task] })),
      );
    case 'UPDATE_TASK':
      return updateProject(state, action.projectId, (p) =>
        updateStage(p, action.stageId, (s) => ({
          ...s,
          tasks: s.tasks.map((t) => (t.id === action.taskId ? { ...t, ...action.patch } : t)),
        })),
      );
    case 'TOGGLE_TASK':
      // 체크하면 완료한 날짜를 남겨 "한 일" 기록과 캘린더 스탬프에 쓰인다.
      return updateProject(state, action.projectId, (p) =>
        updateStage(p, action.stageId, (s) => ({
          ...s,
          tasks: s.tasks.map((t) =>
            t.id === action.taskId
              ? t.done
                ? { ...t, done: false, doneAt: undefined }
                : { ...t, done: true, doneAt: action.today }
              : t,
          ),
        })),
      );
    case 'DELETE_TASK':
      return updateProject(state, action.projectId, (p) =>
        updateStage(p, action.stageId, (s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== action.taskId) })),
      );
    case 'ADD_LOG':
      return updateProject(state, action.projectId, (p) => ({ ...p, logs: [...p.logs, action.log] }));
    case 'DELETE_LOG':
      return updateProject(state, action.projectId, (p) => ({ ...p, logs: p.logs.filter((l) => l.id !== action.logId) }));
    case 'UPSERT_VIDEO': {
      const exists = state.videos.some((v) => v.id === action.video.id);
      return {
        ...state,
        videos: exists ? state.videos.map((v) => (v.id === action.video.id ? action.video : v)) : [...state.videos, action.video],
      };
    }
    case 'DELETE_VIDEO':
      return { ...state, videos: state.videos.filter((v) => v.id !== action.id) };
    case 'SET_VIDEO_STATUS':
      // 단계가 바뀐 날을 기록한다. 업로드 완료로 옮기면 업로드일이 비어 있을 때 오늘로 채운다.
      return {
        ...state,
        videos: state.videos.map((v) => {
          if (v.id !== action.id || v.status === action.status) return v;
          const uploadedAt = action.status === 'uploaded' ? (v.uploadedAt ?? action.today) : undefined;
          return { ...v, status: action.status, statusSince: action.today, uploadedAt, updatedAt: new Date().toISOString() };
        }),
      };
    case 'TOGGLE_VIDEO_CHECK':
      return {
        ...state,
        videos: state.videos.map((v) =>
          v.id !== action.id
            ? v
            : { ...v, checks: v.checks.includes(action.principleId) ? v.checks.filter((c) => c !== action.principleId) : [...v.checks, action.principleId] },
        ),
      };
    case 'SET_CHANNEL':
      return { ...state, channel: { ...state.channel, ...action.patch } };
    case 'ADD_PRINCIPLE':
      return { ...state, channel: { ...state.channel, principles: [...state.channel.principles, action.principle] } };
    case 'UPDATE_PRINCIPLE':
      return {
        ...state,
        channel: { ...state.channel, principles: state.channel.principles.map((p) => (p.id === action.id ? { ...p, text: action.text } : p)) },
      };
    case 'DELETE_PRINCIPLE':
      // 기준을 지우면 영상들의 체크 기록에서도 함께 뺀다.
      return {
        ...state,
        channel: { ...state.channel, principles: state.channel.principles.filter((p) => p.id !== action.id) },
        videos: state.videos.map((v) => (v.checks.includes(action.id) ? { ...v, checks: v.checks.filter((c) => c !== action.id) } : v)),
      };
    case 'MOVE_PRINCIPLE': {
      const i = state.channel.principles.findIndex((p) => p.id === action.id);
      return { ...state, channel: { ...state.channel, principles: swap(state.channel.principles, i, i + action.direction) } };
    }
    case 'SET_VIDEO_YEAR_GOAL': {
      const cur = state.channel.yearGoals[action.year] ?? { targetCount: 0, focus: '' };
      return {
        ...state,
        channel: { ...state.channel, yearGoals: { ...state.channel.yearGoals, [action.year]: { ...cur, ...action.patch } } },
      };
    }
    default:
      return state;
  }
}
