import { describe, expect, it } from 'vitest';
import type { PlannerEvent, Project } from '../../types';
import { buildDayLines } from './dayLines';
import { expandEvents, buildDayMap } from '../events/expandRecurring';
import { DEFAULT_CATEGORIES } from '../../data/defaultCategories';
import type { DayMarks } from '../calendar/useDayMarks';

const ev = (p: Partial<PlannerEvent>): PlannerEvent => ({
  id: 'e', title: '회의', startDate: '2027-01-05', endDate: '2027-01-05', allDay: true, categoryId: 'work',
  important: false, showDday: false, repeat: 'none', createdAt: '', updatedAt: '', ...p,
});

describe('buildDayLines (연력 자세히 보기)', () => {
  const project: Project = {
    id: 'p', name: '책', color: '#3D5A80', startDate: '2027-01-01', status: 'active', createdAt: '', updatedAt: '',
    stages: [{ id: 's', title: '초고', done: false, tasks: [
      { id: 't1', text: '1장', done: true, doneAt: '2027-01-05', dueDate: '2027-01-05' },
      { id: 't2', text: '2장', done: false, dueDate: '2027-01-05', startTime: '20:00' },
    ] }],
    logs: [{ id: 'l', date: '2027-01-05', text: '자료 정리' }],
  };

  it('주요 일정 → 일정 → 할 일 → 한 일 순서, 끝낸 프로젝트 할 일은 한 번만', () => {
    const events = [ev({ id: 'a', title: '팀 회의' }), ev({ id: 'b', title: '엄마 생신', important: true })];
    const dayMap = buildDayMap(expandEvents(events, '2027-01-01', '2027-12-31'), '2027-01-01', '2027-12-31');
    const marks = new Map<string, DayMarks>([
      ['2027-01-05', {
        todos: [{ month: '2027-01', todo: { id: 'x', text: '치과', done: false, priority: 'normal', order: 0, dueDate: '2027-01-05' } }],
        deadlines: [], activity: [], doneTodos: [],
        projectTasksDue: project.stages[0].tasks.map((task) => ({ project, stageId: 's', task })),
        videos: [
          { id: 'v1', title: '촬영 장비 소개', status: 'editing', statusSince: '2027-01-01', targetDate: '2027-01-05', checks: [], createdAt: '', updatedAt: '' },
          { id: 'v2', title: '구독자 Q&A', status: 'uploaded', statusSince: '2027-01-05', uploadedAt: '2027-01-05', checks: [], createdAt: '', updatedAt: '' },
        ],
      }],
    ]);
    const lines = buildDayLines(dayMap, marks, [project], new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c]))).get('2027-01-05')!;
    expect(lines.map((l) => [l.kind, l.text])).toEqual([
      ['event', '엄마 생신'],
      ['event', '팀 회의'],
      ['todo', '치과'],
      ['todo', '2장'],
      ['todo', '▶ 촬영 장비 소개'],
      ['done', '▶ 업로드 구독자 Q&A'],
      ['done', '1장'],
      ['done', '자료 정리'],
    ]);
    expect(lines[0].important).toBe(true);
  });
});
