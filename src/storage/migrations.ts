import type { PlannerData } from '../types';
import { createEmptyData, CURRENT_SCHEMA_VERSION } from './defaults';

/*
 * 저장 형식이 바뀌면 여기에 "이전 버전 → 다음 버전" 변환을 추가한다.
 * 현재는 v1뿐이라, 빠진 선택 필드(설정 기본값 등)를 채우는 정도만 한다.
 * 예) migrations[1] = (d) => ({ ...d, schemaVersion: 2, newField: [] })
 */
type Migration = (data: Record<string, unknown>) => Record<string, unknown>;
const migrations: Record<number, Migration> = {};

export function migrate(raw: unknown): unknown {
  if (typeof raw !== 'object' || raw === null) return raw;
  let data = raw as Record<string, unknown>;
  let version = typeof data.schemaVersion === 'number' ? data.schemaVersion : 0;
  while (version < CURRENT_SCHEMA_VERSION && migrations[version]) {
    data = migrations[version](data);
    version = data.schemaVersion as number;
  }
  if (data.schemaVersion !== CURRENT_SCHEMA_VERSION) return data;
  // 설정에 나중에 추가된 필드가 없으면 기본값으로 채운다(구버전 백업 호환).
  const defaults = createEmptyData();
  const settings = typeof data.settings === 'object' && data.settings !== null ? data.settings : {};
  return {
    ...defaults,
    ...data,
    settings: { ...defaults.settings, ...settings },
  } satisfies Record<string, unknown> as unknown as PlannerData;
}
