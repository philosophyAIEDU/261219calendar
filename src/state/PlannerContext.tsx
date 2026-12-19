import { createContext, useCallback, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import type { Dispatch, ReactNode } from 'react';
import type { PlannerData } from '../types';
import type { PlannerAction } from './actions';
import { plannerReducer } from './plannerReducer';
import {
  createDebouncedSaver,
  loadData,
  requestPersistentStorage,
  subscribeOtherTabs,
  type LoadResult,
} from '../storage/plannerStore';

export type SaveState = { status: 'idle' | 'saving' | 'saved' } | { status: 'error'; message: string };

interface PlannerContextValue {
  data: PlannerData;
  dispatch: Dispatch<PlannerAction>;
  saveState: SaveState;
  loadResult: LoadResult['status'];
  corruptBackupKey?: string;
  dismissLoadNotice: () => void;
}

const PlannerContext = createContext<PlannerContextValue | null>(null);

/*
 * 저장 흐름: reducer로 상태가 바뀔 때마다 300ms 디바운스 저장을 예약한다.
 * 다른 탭에서 바뀐 데이터를 받아 화면만 갱신할 때는 다시 저장하지 않는다(탭 사이 저장 핑퐁 방지).
 */
export function PlannerProvider({ children, initial }: { children: ReactNode; initial?: LoadResult }) {
  const [loaded] = useState<LoadResult>(() => initial ?? loadData());
  const [data, dispatch] = useReducer(plannerReducer, loaded.data);
  const [saveState, setSaveState] = useState<SaveState>({ status: 'idle' });
  const [loadStatus, setLoadStatus] = useState<LoadResult['status']>(loaded.status);
  const skipNextSave = useRef(true); // 첫 렌더(불러온 그대로)는 저장하지 않는다
  const saver = useRef<ReturnType<typeof createDebouncedSaver> | null>(null);

  if (!saver.current) {
    saver.current = createDebouncedSaver((r) =>
      setSaveState(r.ok ? { status: 'saved' } : { status: 'error', message: r.error }),
    );
  }

  useEffect(() => {
    if (skipNextSave.current) {
      skipNextSave.current = false;
      return;
    }
    setSaveState({ status: 'saving' });
    saver.current?.schedule(data);
  }, [data]);

  useEffect(() => {
    const flush = () => saver.current?.flush();
    window.addEventListener('beforeunload', flush);
    void requestPersistentStorage();
    const unsubscribe = subscribeOtherTabs((d) => {
      skipNextSave.current = true;
      dispatch({ type: 'REPLACE_ALL', data: d });
    });
    return () => {
      window.removeEventListener('beforeunload', flush);
      unsubscribe();
      saver.current?.flush();
    };
  }, []);

  const dismissLoadNotice = useCallback(() => setLoadStatus('ok'), []);

  const value = useMemo<PlannerContextValue>(
    () => ({
      data,
      dispatch,
      saveState,
      loadResult: loadStatus,
      corruptBackupKey: loaded.status === 'corrupt' ? loaded.backupKey : undefined,
      dismissLoadNotice,
    }),
    [data, saveState, loadStatus, loaded, dismissLoadNotice],
  );
  return <PlannerContext.Provider value={value}>{children}</PlannerContext.Provider>;
}

export function usePlanner(): PlannerContextValue {
  const ctx = useContext(PlannerContext);
  if (!ctx) throw new Error('usePlanner는 PlannerProvider 안에서만 쓸 수 있습니다.');
  return ctx;
}
