import { describe, expect, it } from 'vitest';
import { createDebouncedSaver, loadData, saveData } from './plannerStore';
import { createEmptyData, STORAGE_KEY } from './defaults';
import { isPlannerData } from './validate';
import { parseBackup } from './backup';
import { plannerReducer } from '../state/plannerReducer';

describe('plannerStore', () => {
  it('저장 후 그대로 불러온다', () => {
    const d = plannerReducer(createEmptyData(), { type: 'SET_YEAR_NOTE', year: '2027', patch: { oneWord: '꾸준함' } });
    expect(saveData(d)).toEqual({ ok: true });
    const r = loadData();
    expect(r.status).toBe('ok');
    expect(r.data.yearNotes['2027'].oneWord).toBe('꾸준함');
  });

  it('처음 실행이면 빈 데이터', () => {
    expect(loadData().status).toBe('empty');
  });

  it('손상된 JSON은 원본을 보관하고 빈 데이터로 시작한다', () => {
    localStorage.setItem(STORAGE_KEY, '{망가진 json');
    const r = loadData();
    expect(r.status).toBe('corrupt');
    if (r.status !== 'corrupt') return;
    expect(r.backupKey.startsWith('planner-data-corrupt-')).toBe(true);
    expect(localStorage.getItem(r.backupKey)).toBe('{망가진 json');
    expect(r.data.events).toEqual([]);
  });

  it('형식이 다른 데이터도 손상으로 처리', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ schemaVersion: 1, events: 'nope' }));
    expect(loadData().status).toBe('corrupt');
  });

  it('구버전(필드 누락) 데이터는 기본값을 채워 불러온다', () => {
    const d = createEmptyData() as unknown as Record<string, unknown>;
    delete d.projects;
    const s = d.settings as Record<string, unknown>;
    delete s.theme;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    const r = loadData();
    expect(r.status).toBe('ok');
    expect(r.data.projects).toEqual([]);
    expect(r.data.settings.theme).toBe('system');
  });

  it('저장 실패(용량 초과)를 알려 준다', () => {
    const storage = {
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    } as unknown as Storage;
    const r = saveData(createEmptyData(), storage);
    expect(r.ok).toBe(false);
  });

  it('디바운스: 여러 번 바뀌어도 한 번만 저장', async () => {
    let calls = 0;
    const saver = createDebouncedSaver(() => calls++, 20);
    saver.schedule(createEmptyData());
    saver.schedule(createEmptyData());
    saver.schedule(createEmptyData());
    await new Promise((r) => setTimeout(r, 50));
    expect(calls).toBe(1);
  });
});

describe('validate / backup', () => {
  it('정상 데이터 통과', () => {
    expect(isPlannerData(createEmptyData())).toBe(true);
  });

  it('잘못된 백업 파일은 거부하고 기존 데이터 유지', () => {
    const existing = plannerReducer(createEmptyData(), { type: 'SET_YEAR_NOTE', year: '2027', patch: { goal: '유지' } });
    saveData(existing);
    for (const bad of ['not json', '{}', JSON.stringify({ ...createEmptyData(), events: [{ id: 1 }] }), JSON.stringify({ ...createEmptyData(), schemaVersion: 99 })]) {
      expect(parseBackup(bad).ok).toBe(false);
    }
    expect(loadData().data.yearNotes['2027'].goal).toBe('유지');
  });

  it('종료일이 시작일보다 앞선 일정은 거부', () => {
    const d = createEmptyData();
    const bad = { ...d, events: [{ id: 'e', title: 't', startDate: '2027-01-05', endDate: '2027-01-04', allDay: true, categoryId: 'work', important: false, showDday: false, repeat: 'none', createdAt: '', updatedAt: '' }] };
    expect(parseBackup(JSON.stringify(bad)).ok).toBe(false);
  });

  it('할 일 시간 형식 검사', () => {
    const withTodo = (t: Record<string, unknown>) => JSON.stringify({ ...createEmptyData(), monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [{ id: 'a', text: 'a', done: false, priority: 'normal', order: 0, ...t }] } } });
    expect(parseBackup(withTodo({ dueDate: '2027-01-02', startTime: '09:00', endTime: '10:30' })).ok).toBe(true);
    expect(parseBackup(withTodo({ startTime: '25:00' })).ok).toBe(false);
  });

  it('올바른 백업은 통과', () => {
    expect(parseBackup(JSON.stringify(createEmptyData())).ok).toBe(true);
  });
});
