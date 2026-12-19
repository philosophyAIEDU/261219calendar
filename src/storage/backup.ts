import { format } from 'date-fns';
import type { PlannerData } from '../types';
import { parseData } from './plannerStore';

export function backupFileName(now: Date = new Date()): string {
  return `planner-backup-${format(now, 'yyyy-MM-dd')}.json`;
}

/** 현재 데이터를 JSON 파일로 내려받는다. 네트워크 전송 없이 브라우저 안에서만 처리. */
export function exportBackup(data: PlannerData): void {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = backupFileName();
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export type ImportResult = { ok: true; data: PlannerData } | { ok: false; error: string };

/** 백업 문자열 검증. 실패하면 기존 데이터는 건드리지 않는다. */
export function parseBackup(text: string): ImportResult {
  const data = parseData(text);
  if (!data) return { ok: false, error: '올바른 플래너 백업 파일이 아닙니다. 기존 데이터는 그대로 유지됩니다.' };
  return { ok: true, data };
}

export async function readBackupFile(file: File): Promise<ImportResult> {
  try {
    return parseBackup(await file.text());
  } catch {
    return { ok: false, error: '파일을 읽지 못했습니다.' };
  }
}
