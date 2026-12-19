import { describe, expect, it } from 'vitest';
import { plannerReducer } from './plannerReducer';
import { createEmptyData } from '../storage/defaults';
import type { PlannerData, PlannerEvent, Project } from '../types';

const ev = (p: Partial<PlannerEvent> = {}): PlannerEvent => ({
  id: 'e1', title: '회의', startDate: '2027-01-05', endDate: '2027-01-05', allDay: true, categoryId: 'work',
  important: false, showDday: false, repeat: 'none', createdAt: '', updatedAt: '', ...p,
});

let n = 0;
const makeId = () => `new${++n}`;

describe('plannerReducer — 일정', () => {
  it('추가·수정·삭제', () => {
    let s = plannerReducer(createEmptyData(), { type: 'UPSERT_EVENT', event: ev() });
    expect(s.events).toHaveLength(1);
    s = plannerReducer(s, { type: 'UPSERT_EVENT', event: ev({ title: '수정됨' }) });
    expect(s.events).toHaveLength(1);
    expect(s.events[0].title).toBe('수정됨');
    s = plannerReducer(s, { type: 'DELETE_EVENT', id: 'e1' });
    expect(s.events).toHaveLength(0);
  });

  it('반복 일정: 이 일정만 / 이후 모두 삭제', () => {
    let s = plannerReducer(createEmptyData(), { type: 'UPSERT_EVENT', event: ev({ repeat: 'weekly' }) });
    s = plannerReducer(s, { type: 'DELETE_OCCURRENCE', id: 'e1', date: '2027-01-12' });
    expect(s.events[0].exceptions).toEqual(['2027-01-12']);
    s = plannerReducer(s, { type: 'DELETE_FUTURE', id: 'e1', fromDate: '2027-01-19' });
    expect(s.events[0].repeatUntil).toBe('2027-01-18');
    s = plannerReducer(s, { type: 'DELETE_FUTURE', id: 'e1', fromDate: '2027-01-05' });
    expect(s.events).toHaveLength(0);
  });

  it('카테고리 삭제 시 일정은 "기타"로 이동', () => {
    let s = plannerReducer(createEmptyData(), { type: 'UPSERT_EVENT', event: ev({ categoryId: 'study' }) });
    s = plannerReducer(s, { type: 'DELETE_CATEGORY', id: 'study' });
    expect(s.categories.some((c) => c.id === 'study')).toBe(false);
    expect(s.events[0].categoryId).toBe('etc');
    // 기타는 지울 수 없다
    expect(plannerReducer(s, { type: 'DELETE_CATEGORY', id: 'etc' }).categories.some((c) => c.id === 'etc')).toBe(true);
  });
});

describe('plannerReducer — 할 일', () => {
  const withTodos = (): PlannerData => {
    let s = createEmptyData();
    for (const [id, done] of [['a', false], ['b', true], ['c', false]] as const) {
      s = plannerReducer(s, { type: 'ADD_TODO', month: '2027-01', todo: { id, text: id, done, priority: 'normal', order: 0 } });
    }
    return s;
  };

  it('미완료 할 일을 다음 달로 넘긴다 (복사 + 넘김 표시)', () => {
    let s = plannerReducer(withTodos(), { type: 'CARRY_OVER_TODOS', month: '2027-01', makeId });
    expect(s.monthNotes['2027-02'].todos.map((t) => t.text)).toEqual(['a', 'c']);
    expect(s.monthNotes['2027-01'].todos.filter((t) => t.carriedTo === '2027-02').map((t) => t.id)).toEqual(['a', 'c']);
    // 두 번 눌러도 중복으로 넘어가지 않는다
    s = plannerReducer(s, { type: 'CARRY_OVER_TODOS', month: '2027-01', makeId });
    expect(s.monthNotes['2027-02'].todos).toHaveLength(2);
  });

  it('넘길 때 날짜·시간도 함께 복사', () => {
    let s = plannerReducer(createEmptyData(), { type: 'ADD_TODO', month: '2027-03', todo: { id: 'x', text: 'x', done: false, priority: 'normal', order: 0, dueDate: '2027-03-30', startTime: '09:00', endTime: '10:00' } });
    s = plannerReducer(s, { type: 'CARRY_OVER_TODOS', month: '2027-03', makeId });
    expect(s.monthNotes['2027-04'].todos[0]).toMatchObject({ dueDate: '2027-03-30', startTime: '09:00', endTime: '10:00' });
  });

  it('12월 → 다음 해 1월', () => {
    let s = plannerReducer(createEmptyData(), { type: 'ADD_TODO', month: '2027-12', todo: { id: 'x', text: 'x', done: false, priority: 'high', order: 0 } });
    s = plannerReducer(s, { type: 'CARRY_OVER_TODOS', month: '2027-12', makeId });
    expect(s.monthNotes['2028-01'].todos[0].priority).toBe('high');
  });

  it('순서 변경', () => {
    const s = plannerReducer(withTodos(), { type: 'MOVE_TODO', month: '2027-01', id: 'c', direction: -1 });
    expect([...s.monthNotes['2027-01'].todos].sort((x, y) => x.order - y.order).map((t) => t.id)).toEqual(['a', 'c', 'b']);
  });

  it('목표는 최대 5개', () => {
    let s = createEmptyData();
    for (let i = 0; i < 7; i++) s = plannerReducer(s, { type: 'ADD_GOAL', month: '2027-01', goal: { id: `g${i}`, text: 't', done: false } });
    expect(s.monthNotes['2027-01'].goals).toHaveLength(5);
  });
});

describe('plannerReducer — 프로젝트', () => {
  const project: Project = {
    id: 'p1', name: '책 쓰기', color: '#3D5A80', startDate: '2027-01-01', status: 'active',
    stages: [{ id: 's1', title: '초고', done: false, tasks: [{ id: 't1', text: '1장', done: false }] }],
    logs: [], createdAt: '', updatedAt: '',
  };
  it('할 일 체크 시 완료일 기록, 다시 누르면 해제', () => {
    let s = plannerReducer(createEmptyData(), { type: 'UPSERT_PROJECT', project });
    s = plannerReducer(s, { type: 'TOGGLE_TASK', projectId: 'p1', stageId: 's1', taskId: 't1', today: '2027-01-10' });
    expect(s.projects[0].stages[0].tasks[0]).toMatchObject({ done: true, doneAt: '2027-01-10' });
    s = plannerReducer(s, { type: 'TOGGLE_TASK', projectId: 'p1', stageId: 's1', taskId: 't1', today: '2027-01-11' });
    expect(s.projects[0].stages[0].tasks[0].doneAt).toBeUndefined();
  });
});
