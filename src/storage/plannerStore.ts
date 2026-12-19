import type { PlannerData } from '../types';
import { createEmptyData, STORAGE_KEY } from './defaults';
import { isPlannerData } from './validate';
import { migrate } from './migrations';

export type LoadResult =
  | { status: 'ok'; data: PlannerData }
  | { status: 'empty'; data: PlannerData }
  | { status: 'corrupt'; data: PlannerData; backupKey: string };

/*
 * 불러오기 흐름
 *  1) 키가 없으면 빈 데이터로 시작(첫 실행)
 *  2) JSON 파싱 → 마이그레이션 → 타입 가드 검사
 *  3) 어느 단계든 실패하면 원본 문자열을 planner-data-corrupt-<시각> 키에 그대로 보관하고
 *     빈 데이터로 시작한다. 사용자의 데이터를 절대 덮어써서 잃어버리지 않기 위함.
 */
export function loadData(storage: Storage = localStorage): LoadResult {
  let raw: string | null = null;
  try {
    raw = storage.getItem(STORAGE_KEY);
  } catch {
    return { status: 'empty', data: createEmptyData() };
  }
  if (raw === null) return { status: 'empty', data: createEmptyData() };
  const parsed = parseData(raw);
  if (parsed) return { status: 'ok', data: parsed };

  const backupKey = `${STORAGE_KEY}-corrupt-${new Date().toISOString().replace(/[:.]/g, '-')}`;
  try {
    storage.setItem(backupKey, raw);
    storage.removeItem(STORAGE_KEY);
  } catch {
    /* 보관조차 실패하면 원본 키를 지우지 않고 그대로 둔다 */
  }
  return { status: 'corrupt', data: createEmptyData(), backupKey };
}

/** 문자열 → 검증된 PlannerData. 형식이 맞지 않으면 null. */
export function parseData(raw: string): PlannerData | null {
  try {
    const migrated = migrate(JSON.parse(raw));
    return isPlannerData(migrated) ? migrated : null;
  } catch {
    return null;
  }
}

export type SaveResult = { ok: true } | { ok: false; error: string };

export function saveData(data: PlannerData, storage: Storage = localStorage): SaveResult {
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(data));
    return { ok: true };
  } catch (e) {
    const quota = e instanceof DOMException && (e.name === 'QuotaExceededError' || e.code === 22);
    return {
      ok: false,
      error: quota
        ? '브라우저 저장 공간이 가득 찼습니다.'
        : '브라우저에 저장하지 못했습니다.',
    };
  }
}

/**
 * 연속된 변경을 300ms 동안 모아 한 번만 저장한다(입력할 때마다 JSON 전체를 쓰지 않도록).
 * flush()는 창을 닫기 직전처럼 즉시 저장이 필요할 때 쓴다.
 */
export function createDebouncedSaver(onResult: (r: SaveResult) => void, delay = 300, storage?: Storage) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let pending: PlannerData | undefined;
  const flush = () => {
    if (timer) clearTimeout(timer);
    timer = undefined;
    if (pending) {
      const d = pending;
      pending = undefined;
      onResult(saveData(d, storage ?? localStorage));
    }
  };
  return {
    schedule(data: PlannerData) {
      pending = data;
      if (timer) clearTimeout(timer);
      timer = setTimeout(flush, delay);
    },
    flush,
    cancel() {
      if (timer) clearTimeout(timer);
      timer = undefined;
      pending = undefined;
    },
  };
}

/** 다른 탭에서 같은 키가 바뀌면 콜백. 반환값은 구독 해제 함수. */
export function subscribeOtherTabs(onChange: (data: PlannerData) => void): () => void {
  const handler = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY || e.newValue === null) return;
    const parsed = parseData(e.newValue);
    if (parsed) onChange(parsed);
  };
  window.addEventListener('storage', handler);
  return () => window.removeEventListener('storage', handler);
}

/** 브라우저가 저장 공간이 부족할 때 데이터를 임의로 지우지 않도록 요청한다. 지원하지 않으면 무시. */
export async function requestPersistentStorage(): Promise<boolean> {
  try {
    if (navigator.storage?.persist) {
      if (await navigator.storage.persisted?.()) return true;
      return await navigator.storage.persist();
    }
  } catch {
    /* 무시 */
  }
  return false;
}
