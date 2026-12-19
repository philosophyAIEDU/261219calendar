import type { Category } from '../types';

export const ETC_CATEGORY_ID = 'etc';

export const DEFAULT_CATEGORIES: Category[] = [
  { id: 'work', name: '업무', color: '#4A7BD0' },
  { id: 'personal', name: '개인', color: '#3FA27A' },
  { id: 'family', name: '가족', color: '#E08A3C' },
  { id: 'study', name: '공부', color: '#8B6BD1' },
  { id: 'anniversary', name: '기념일', color: '#D9669B' },
  { id: ETC_CATEGORY_ID, name: '기타', color: '#8A8F98' },
];
