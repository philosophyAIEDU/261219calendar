import { describe, expect, it } from 'vitest';
import type { Project } from '../../types';
import { getProjectStats } from './projectStats';

const base: Project = {
  id: 'p', name: '책', color: '#000', startDate: '2027-01-01', targetDate: '2027-03-01', status: 'active',
  stages: [
    { id: 's1', title: '기획', done: false, tasks: [{ id: 'a', text: 'a', done: true, doneAt: '2027-01-05' }] },
    { id: 's2', title: '초고', done: false, tasks: [{ id: 'b', text: 'b', done: true, doneAt: '2027-01-10' }, { id: 'c', text: 'c', done: true, doneAt: '2027-01-11' }, { id: 'd', text: 'd', done: false }] },
    { id: 's3', title: '출간', done: false, tasks: [] },
  ],
  logs: [], createdAt: '', updatedAt: '',
};

describe('projectStats', () => {
  it('진행률·현재 단계·다음 한 걸음', () => {
    const s = getProjectStats(base, '2027-01-12');
    expect(s.total).toBe(5); // 할 일 4개 + 할 일 없는 단계 1개
    expect(s.done).toBe(3);
    expect(s.currentStageIndex).toBe(1);
    expect(s.nextTask?.task.id).toBe('d');
    expect(s.daysLeft).toBe(48);
    expect(s.inFinishZone).toBe(false);
  });

  it('7일 이상 손 안 대면 멈춤', () => {
    expect(getProjectStats(base, '2027-01-17').stalled).toBe(false);
    expect(getProjectStats(base, '2027-01-18').stalled).toBe(true);
  });

  it('75% 이상이면 마무리 구간, 모두 끝나면 완주 선언 대기', () => {
    const p = structuredClone(base);
    p.stages[1].tasks[2].done = true;
    expect(getProjectStats(p, '2027-01-12').inFinishZone).toBe(true);
    p.stages[2].done = true;
    expect(getProjectStats(p, '2027-01-12').readyToFinish).toBe(true);
    p.status = 'done';
    expect(getProjectStats(p, '2027-01-12').readyToFinish).toBe(false);
  });
});
