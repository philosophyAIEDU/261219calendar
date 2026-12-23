export type DateStr = string; // 'YYYY-MM-DD'
export type MonthKey = string; // 'YYYY-MM'

export interface Category {
  id: string;
  name: string;
  color: string;
}

export type RepeatRule = 'none' | 'weekly' | 'monthly' | 'yearly';

export interface PlannerEvent {
  id: string;
  title: string;
  startDate: DateStr;
  endDate: DateStr;
  allDay: boolean;
  startTime?: string; // 'HH:mm'
  endTime?: string;
  categoryId: string;
  location?: string;
  memo?: string;
  important: boolean;
  showDday: boolean;
  repeat: RepeatRule;
  repeatUntil?: DateStr;
  exceptions?: DateStr[];
  createdAt: string;
  updatedAt: string;
}

/** 화면에 표시하기 위해 반복 규칙을 펼친 일정 1회분 */
export interface EventOccurrence {
  event: PlannerEvent;
  /** 이번 회차의 시작·종료일 */
  start: DateStr;
  end: DateStr;
  /** 반복 일정에서 이 회차를 가리키는 원래 기준 날짜(예외 처리용) */
  occurrenceDate: DateStr;
}

export interface Goal {
  id: string;
  text: string;
  done: boolean;
  note?: string;
}

export type Priority = 'high' | 'normal' | 'low';

export interface Todo {
  id: string;
  text: string;
  done: boolean;
  dueDate?: DateStr;
  /** 'HH:mm' — 날짜(dueDate)가 있을 때만 의미가 있다 */
  startTime?: string;
  endTime?: string;
  priority: Priority;
  order: number;
  /** 다음 달로 넘어간 원래 할 일에 붙는다(넘어간 달) */
  carriedTo?: MonthKey;
  /** 지난달에서 넘어온 할 일이면 처음 적었던 달 */
  carriedFrom?: MonthKey;
  /** 완료 체크한 날 — "한 일 기록"에 쓰인다 */
  doneAt?: DateStr;
  /** 장소 */
  place?: string;
  /** 할 내용·진행 순서(수업이라면 커리큘럼) */
  plan?: string;
  /** 준비할 것 체크리스트 */
  prep?: PrepItem[];
  memo?: string;
}

export interface PrepItem {
  id: string;
  text: string;
  done: boolean;
}

export interface MonthNote {
  goals: Goal[];
  todos: Todo[];
  resolution: string;
  lifemapMemo: string;
  reviewGood?: string;
  reviewBad?: string;
}

export interface YearNote {
  oneWord: string;
  goal: string;
  actionPlan: string[];
}

export type HolidayType = 'holiday' | 'substitute' | 'temporary' | 'anniversary';

export interface Holiday {
  date: DateStr;
  name: string;
  shortName: string;
  type: HolidayType;
  isOff: boolean;
  source: 'official' | 'computed' | 'user';
}

export type ThemePref = 'system' | 'light' | 'dark';
export type ViewMode = 'month' | 'year' | 'projects' | 'videos';

export interface PlannerSettings {
  weekStartsOn: 0 | 1;
  lastView: ViewMode;
  lastDate: DateStr;
  hiddenCategoryIds: string[];
  collapsedSections: string[];
  lastBackupAt?: string;
  theme: ThemePref;
  showAnniversaries: boolean;
  fontSize: 'small' | 'normal' | 'large';
  /** 연력 칸에 일정·한 일 제목까지 보여 줄지(자세히) 점만 보여 줄지(간단히) */
  lifemapDetail: boolean;
  /** 연력 머리 영역(올해의 한 단어·목표·실천 계획)을 펼쳐 둘지 */
  lifemapHeaderOpen: boolean;
  backupReminderDismissedAt?: string;
}

export interface PlannerData {
  schemaVersion: 1;
  events: PlannerEvent[];
  categories: Category[];
  customHolidays: Holiday[];
  monthNotes: Record<MonthKey, MonthNote>;
  yearNotes: Record<string, YearNote>;
  projects: Project[];
  videos: Video[];
  channel: ChannelPlan;
  settings: PlannerSettings;
}

/* ───── 영상(채널) 관리 ─────
 * 채널 방향성과 "꼭 지킬 기준"을 적어 두고, 영상마다 기준을 체크해 방향을 놓치지 않게 한다.
 * 영상은 아이디어 → 기획 → 대본 → 촬영 → 편집 → 업로드 완료 순서로 관리한다. */
export type VideoStatus = 'idea' | 'planned' | 'script' | 'filming' | 'editing' | 'uploaded';

export interface Video {
  id: string;
  title: string;
  /** 시리즈·주제 (예: 입문 시리즈, 리뷰, 브이로그) */
  series?: string;
  status: VideoStatus;
  /** 지금 단계에 들어온 날 — 한 단계에 오래 머물면 알려 준다 */
  statusSince: DateStr;
  /** 업로드 예정일 */
  targetDate?: DateStr;
  uploadedAt?: DateStr;
  url?: string;
  /** 핵심 메시지·메모 */
  memo?: string;
  /** 체크한 채널 기준(Principle id) */
  checks: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Principle {
  id: string;
  text: string;
}

export interface VideoYearGoal {
  /** 올해 올릴 영상 수 목표 (0이면 미정) */
  targetCount: number;
  /** 올해 집중할 주제·방향 */
  focus: string;
}

export interface ChannelPlan {
  /** 채널 방향성: 누구에게 무엇을 */
  mission: string;
  /** 주 시청자 */
  audience: string;
  principles: Principle[];
  yearGoals: Record<string, VideoYearGoal>;
}

/* ───── 프로젝트(책 쓰기·앱 개발 같은 장기 작업) ─────
 * 단계(stage) → 할 일(task) 구조. 할 일을 체크하면 doneAt이 기록되어 "한 일"이 된다.
 * 할 일로 잡기 애매한 작업은 WorkLog(작업 기록)로 남긴다. */
export interface ProjectTask {
  id: string;
  text: string;
  done: boolean;
  doneAt?: DateStr;
  dueDate?: DateStr;
  startTime?: string; // 'HH:mm'
  endTime?: string;
}

export interface ProjectStage {
  id: string;
  title: string;
  /** 할 일이 없는 단계는 이 값으로 완료 여부를 정한다 */
  done: boolean;
  tasks: ProjectTask[];
}

export interface WorkLog {
  id: string;
  date: DateStr;
  text: string;
}

export type ProjectStatus = 'active' | 'paused' | 'done';

export interface Project {
  id: string;
  name: string;
  color: string;
  /** 이 일을 끝내면 무엇이 좋은지 — 끝맺음 동기 */
  why?: string;
  startDate: DateStr;
  targetDate?: DateStr;
  status: ProjectStatus;
  stages: ProjectStage[];
  logs: WorkLog[];
  doneAt?: DateStr;
  createdAt: string;
  updatedAt: string;
}
