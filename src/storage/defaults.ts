import type { MonthNote, PlannerData, YearNote } from '../types';
import { DEFAULT_CATEGORIES } from '../data/defaultCategories';
import { todayStr } from '../utils/date';

export const STORAGE_KEY = 'planner-data';
export const CURRENT_SCHEMA_VERSION = 1 as const;

export function createEmptyData(): PlannerData {
  return {
    schemaVersion: CURRENT_SCHEMA_VERSION,
    events: [],
    categories: DEFAULT_CATEGORIES.map((c) => ({ ...c })),
    customHolidays: [],
    monthNotes: {},
    yearNotes: {},
    projects: [],
    videos: [],
    channel: { mission: '', audience: '', principles: [], yearGoals: {} },
    settings: {
      weekStartsOn: 0,
      lastView: 'month',
      lastDate: todayStr(),
      hiddenCategoryIds: [],
      collapsedSections: [],
      theme: 'system',
      showAnniversaries: true,
      fontSize: 'normal',
      lifemapDetail: true,
      lifemapHeaderOpen: false,
    },
  };
}

export const emptyMonthNote = (): MonthNote => ({ goals: [], todos: [], resolution: '', lifemapMemo: '' });
export const emptyYearNote = (): YearNote => ({ oneWord: '', goal: '', actionPlan: ['', '', '', '', ''] });
