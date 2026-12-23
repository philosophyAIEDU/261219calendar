import type {
  Category,
  DateStr,
  Goal,
  Holiday,
  MonthKey,
  MonthNote,
  PlannerData,
  PlannerEvent,
  PlannerSettings,
  Project,
  ProjectStage,
  ProjectTask,
  Todo,
  YearNote,
  ChannelPlan,
  Principle,
  Video,
  VideoStatus,
  VideoYearGoal,
} from '../types';

export type MonthTextField = 'resolution' | 'lifemapMemo' | 'reviewGood' | 'reviewBad';

export type PlannerAction =
  | { type: 'REPLACE_ALL'; data: PlannerData }
  // 일정
  | { type: 'UPSERT_EVENT'; event: PlannerEvent }
  | { type: 'DELETE_EVENT'; id: string }
  | { type: 'DELETE_OCCURRENCE'; id: string; date: DateStr }
  | { type: 'DELETE_FUTURE'; id: string; fromDate: DateStr }
  | { type: 'MOVE_EVENT'; id: string; newStart: DateStr }
  // 카테고리
  | { type: 'UPSERT_CATEGORY'; category: Category }
  | { type: 'DELETE_CATEGORY'; id: string }
  // 설정
  | { type: 'SET_SETTINGS'; patch: Partial<PlannerSettings> }
  | { type: 'TOGGLE_SECTION'; section: string }
  // 월 메모
  | { type: 'ADD_GOAL'; month: MonthKey; goal: Goal }
  | { type: 'UPDATE_GOAL'; month: MonthKey; id: string; patch: Partial<Goal> }
  | { type: 'DELETE_GOAL'; month: MonthKey; id: string }
  | { type: 'ADD_TODO'; month: MonthKey; todo: Todo }
  | { type: 'UPDATE_TODO'; month: MonthKey; id: string; patch: Partial<Todo> }
  | { type: 'DELETE_TODO'; month: MonthKey; id: string }
  | { type: 'MOVE_TODO'; month: MonthKey; id: string; direction: -1 | 1 }
  | { type: 'REORDER_TODO'; month: MonthKey; fromId: string; toId: string }
  | { type: 'CARRY_OVER_TODOS'; month: MonthKey; makeId: () => string }
  /** 지난 달들에 남은 미완료 할 일을 이번 달로 자동으로 가져온다 */
  | { type: 'AUTO_CARRY_TODOS'; currentMonth: MonthKey; makeId: () => string }
  | { type: 'SET_TODO_DONE'; month: MonthKey; id: string; done: boolean; today: DateStr }
  | { type: 'SET_MONTH_TEXT'; month: MonthKey; field: MonthTextField; value: string }
  | { type: 'SET_YEAR_NOTE'; year: string; patch: Partial<YearNote> }
  // 사용자 공휴일
  | { type: 'ADD_CUSTOM_HOLIDAY'; holiday: Holiday }
  | { type: 'DELETE_CUSTOM_HOLIDAY'; date: DateStr; name: string }
  // 프로젝트
  | { type: 'UPSERT_PROJECT'; project: Project }
  | { type: 'PATCH_PROJECT'; id: string; patch: Partial<Project> }
  | { type: 'DELETE_PROJECT'; id: string }
  | { type: 'ADD_STAGE'; projectId: string; stage: ProjectStage }
  | { type: 'UPDATE_STAGE'; projectId: string; stageId: string; patch: Partial<ProjectStage> }
  | { type: 'DELETE_STAGE'; projectId: string; stageId: string }
  | { type: 'MOVE_STAGE'; projectId: string; stageId: string; direction: -1 | 1 }
  | { type: 'ADD_TASK'; projectId: string; stageId: string; task: ProjectTask }
  | { type: 'UPDATE_TASK'; projectId: string; stageId: string; taskId: string; patch: Partial<ProjectTask> }
  | { type: 'TOGGLE_TASK'; projectId: string; stageId: string; taskId: string; today: DateStr }
  | { type: 'DELETE_TASK'; projectId: string; stageId: string; taskId: string }
  | { type: 'ADD_LOG'; projectId: string; log: { id: string; date: DateStr; text: string } }
  | { type: 'DELETE_LOG'; projectId: string; logId: string }
  // 영상
  | { type: 'UPSERT_VIDEO'; video: Video }
  | { type: 'DELETE_VIDEO'; id: string }
  | { type: 'SET_VIDEO_STATUS'; id: string; status: VideoStatus; today: DateStr }
  | { type: 'TOGGLE_VIDEO_CHECK'; id: string; principleId: string }
  | { type: 'SET_CHANNEL'; patch: Partial<Pick<ChannelPlan, 'mission' | 'audience'>> }
  | { type: 'ADD_PRINCIPLE'; principle: Principle }
  | { type: 'UPDATE_PRINCIPLE'; id: string; text: string }
  | { type: 'DELETE_PRINCIPLE'; id: string }
  | { type: 'MOVE_PRINCIPLE'; id: string; direction: -1 | 1 }
  | { type: 'SET_VIDEO_YEAR_GOAL'; year: string; patch: Partial<VideoYearGoal> };

export type { MonthNote };
