import type {
  PrepItem,
  Category,
  Goal,
  Holiday,
  MonthNote,
  PlannerData,
  PlannerEvent,
  PlannerSettings,
  Project,
  Video,
  ChannelPlan,
  ProjectStage,
  ProjectTask,
  WorkLog,
  Todo,
  YearNote,
} from '../types';
import { isValidDateStr, isValidTimeStr } from '../utils/date';

/*
 * 가져오기 파일·localStorage 값은 외부 입력이므로 구조 전체를 런타임에 검사한다.
 * 하나라도 어긋나면 false → 호출하는 쪽에서 기존 데이터를 유지한다.
 */
type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);
const isStr = (v: unknown): v is string => typeof v === 'string';
const isBool = (v: unknown): v is boolean => typeof v === 'boolean';
const optStr = (v: unknown) => v === undefined || isStr(v);
const optTime = (v: unknown) => v === undefined || isValidTimeStr(v);
const isArrOf = <T>(v: unknown, guard: (x: unknown) => x is T): v is T[] => Array.isArray(v) && v.every(guard);
const isMonthKey = (k: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(k);

export function isCategory(v: unknown): v is Category {
  return isObj(v) && isStr(v.id) && isStr(v.name) && isStr(v.color);
}

export function isPlannerEvent(v: unknown): v is PlannerEvent {
  if (!isObj(v)) return false;
  return (
    isStr(v.id) &&
    isStr(v.title) &&
    isValidDateStr(v.startDate) &&
    isValidDateStr(v.endDate) &&
    v.endDate >= v.startDate &&
    isBool(v.allDay) &&
    (v.startTime === undefined || isValidTimeStr(v.startTime)) &&
    (v.endTime === undefined || isValidTimeStr(v.endTime)) &&
    isStr(v.categoryId) &&
    optStr(v.location) &&
    optStr(v.memo) &&
    isBool(v.important) &&
    isBool(v.showDday) &&
    (v.repeat === 'none' || v.repeat === 'weekly' || v.repeat === 'monthly' || v.repeat === 'yearly') &&
    (v.repeatUntil === undefined || isValidDateStr(v.repeatUntil)) &&
    (v.exceptions === undefined || isArrOf(v.exceptions, isValidDateStr)) &&
    isStr(v.createdAt) &&
    isStr(v.updatedAt)
  );
}

const isGoal = (v: unknown): v is Goal =>
  isObj(v) && isStr(v.id) && isStr(v.text) && isBool(v.done) && optStr(v.note);

const isPrepItem = (p: unknown): p is PrepItem => isObj(p) && isStr(p.id) && isStr(p.text) && isBool(p.done);

const isTodo = (v: unknown): v is Todo =>
  isObj(v) &&
  isStr(v.id) &&
  isStr(v.text) &&
  isBool(v.done) &&
  (v.dueDate === undefined || isValidDateStr(v.dueDate)) &&
  optTime(v.startTime) &&
  optTime(v.endTime) &&
  (v.priority === 'high' || v.priority === 'normal' || v.priority === 'low') &&
  typeof v.order === 'number' &&
  (v.carriedTo === undefined || (isStr(v.carriedTo) && isMonthKey(v.carriedTo))) &&
  (v.carriedFrom === undefined || (isStr(v.carriedFrom) && isMonthKey(v.carriedFrom))) &&
  (v.doneAt === undefined || isValidDateStr(v.doneAt)) &&
  optStr(v.place) &&
  optStr(v.plan) &&
  optStr(v.memo) &&
  (v.prep === undefined || isArrOf(v.prep, isPrepItem));

const isMonthNote = (v: unknown): v is MonthNote =>
  isObj(v) &&
  isArrOf(v.goals, isGoal) &&
  isArrOf(v.todos, isTodo) &&
  isStr(v.resolution) &&
  isStr(v.lifemapMemo) &&
  optStr(v.reviewGood) &&
  optStr(v.reviewBad);

const isYearNote = (v: unknown): v is YearNote =>
  isObj(v) && isStr(v.oneWord) && isStr(v.goal) && isArrOf(v.actionPlan, isStr);

export const isHoliday = (v: unknown): v is Holiday =>
  isObj(v) &&
  isValidDateStr(v.date) &&
  isStr(v.name) &&
  isStr(v.shortName) &&
  (v.type === 'holiday' || v.type === 'substitute' || v.type === 'temporary' || v.type === 'anniversary') &&
  isBool(v.isOff) &&
  (v.source === 'official' || v.source === 'computed' || v.source === 'user');

const isSettings = (v: unknown): v is PlannerSettings =>
  isObj(v) &&
  (v.weekStartsOn === 0 || v.weekStartsOn === 1) &&
  (v.lastView === 'month' || v.lastView === 'year' || v.lastView === 'projects' || v.lastView === 'videos') &&
  isValidDateStr(v.lastDate) &&
  isArrOf(v.hiddenCategoryIds, isStr) &&
  isArrOf(v.collapsedSections, isStr) &&
  optStr(v.lastBackupAt) &&
  (v.theme === 'system' || v.theme === 'light' || v.theme === 'dark') &&
  isBool(v.showAnniversaries) &&
  (v.fontSize === 'small' || v.fontSize === 'normal' || v.fontSize === 'large') &&
  isBool(v.lifemapDetail) &&
  isBool(v.lifemapHeaderOpen) &&
  optStr(v.backupReminderDismissedAt);

const isProjectTask = (v: unknown): v is ProjectTask =>
  isObj(v) &&
  isStr(v.id) &&
  isStr(v.text) &&
  isBool(v.done) &&
  (v.doneAt === undefined || isValidDateStr(v.doneAt)) &&
  (v.dueDate === undefined || isValidDateStr(v.dueDate)) &&
  optTime(v.startTime) &&
  optTime(v.endTime);

const isProjectStage = (v: unknown): v is ProjectStage =>
  isObj(v) && isStr(v.id) && isStr(v.title) && isBool(v.done) && isArrOf(v.tasks, isProjectTask);

const isWorkLog = (v: unknown): v is WorkLog =>
  isObj(v) && isStr(v.id) && isValidDateStr(v.date) && isStr(v.text);

export const isProject = (v: unknown): v is Project =>
  isObj(v) &&
  isStr(v.id) &&
  isStr(v.name) &&
  isStr(v.color) &&
  optStr(v.why) &&
  isValidDateStr(v.startDate) &&
  (v.targetDate === undefined || isValidDateStr(v.targetDate)) &&
  (v.status === 'active' || v.status === 'paused' || v.status === 'done') &&
  isArrOf(v.stages, isProjectStage) &&
  isArrOf(v.logs, isWorkLog) &&
  (v.doneAt === undefined || isValidDateStr(v.doneAt)) &&
  isStr(v.createdAt) &&
  isStr(v.updatedAt);

const VIDEO_STATUSES = ['idea', 'planned', 'script', 'filming', 'editing', 'uploaded'];

export const isVideo = (v: unknown): v is Video =>
  isObj(v) &&
  isStr(v.id) &&
  isStr(v.title) &&
  optStr(v.series) &&
  typeof v.status === 'string' &&
  VIDEO_STATUSES.includes(v.status) &&
  isValidDateStr(v.statusSince) &&
  (v.targetDate === undefined || isValidDateStr(v.targetDate)) &&
  (v.uploadedAt === undefined || isValidDateStr(v.uploadedAt)) &&
  optStr(v.url) &&
  optStr(v.memo) &&
  isArrOf(v.checks, isStr) &&
  isStr(v.createdAt) &&
  isStr(v.updatedAt);

const isChannel = (v: unknown): v is ChannelPlan =>
  isObj(v) &&
  isStr(v.mission) &&
  isStr(v.audience) &&
  isArrOf(v.principles, (p): p is { id: string; text: string } => isObj(p) && isStr(p.id) && isStr(p.text)) &&
  isObj(v.yearGoals) &&
  Object.entries(v.yearGoals).every(
    ([k, g]) => /^\d{4}$/.test(k) && isObj(g) && typeof g.targetCount === 'number' && g.targetCount >= 0 && isStr(g.focus),
  );

function isRecordOf<T>(v: unknown, keyOk: (k: string) => boolean, guard: (x: unknown) => x is T): v is Record<string, T> {
  return isObj(v) && Object.entries(v).every(([k, x]) => keyOk(k) && guard(x));
}

export function isPlannerData(v: unknown): v is PlannerData {
  return (
    isObj(v) &&
    v.schemaVersion === 1 &&
    isArrOf(v.events, isPlannerEvent) &&
    isArrOf(v.categories, isCategory) &&
    isArrOf(v.customHolidays, isHoliday) &&
    isRecordOf(v.monthNotes, isMonthKey, isMonthNote) &&
    isRecordOf(v.yearNotes, (k) => /^\d{4}$/.test(k), isYearNote) &&
    isArrOf(v.projects, isProject) &&
    isArrOf(v.videos, isVideo) &&
    isChannel(v.channel) &&
    isSettings(v.settings)
  );
}
