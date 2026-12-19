import { TriangleAlert, X } from 'lucide-react';
import { differenceInCalendarDays, parseISO } from 'date-fns';
import { usePlanner } from '../state/PlannerContext';
import { useExportBackup } from '../features/settings/BackupSection';
import { Button, IconButton } from './Button';

/** 저장 실패 / 손상 데이터 복구 안내 */
export function StorageBanners() {
  const { saveState, loadResult, corruptBackupKey, dismissLoadNotice } = usePlanner();
  const doExport = useExportBackup();
  return (
    <>
      {saveState.status === 'error' && (
        <div role="alert" className="no-print flex flex-wrap items-center gap-3 border-b border-holiday/40 bg-holiday-bg px-4 py-2 text-holiday">
          <TriangleAlert size={18} aria-hidden />
          <span className="flex-1">{saveState.message} 지금 내용이 사라지지 않도록 백업 파일로 내보내 주세요.</span>
          <Button variant="danger" onClick={doExport}>백업 파일로 내보내기</Button>
        </div>
      )}
      {loadResult === 'corrupt' && (
        <div role="alert" className="no-print flex flex-wrap items-center gap-3 border-b border-warn/40 bg-warn/10 px-4 py-2">
          <TriangleAlert size={18} className="text-warn" aria-hidden />
          <span className="flex-1 text-sm">
            저장된 데이터를 읽을 수 없어 빈 상태로 시작했어요. 원본은 브라우저에 <code className="rounded bg-surface px-1">{corruptBackupKey}</code> 이름으로 보관해 두었어요. 백업 파일이 있다면 설정 → 백업 가져오기로 복구할 수 있어요.
          </span>
          <IconButton label="안내 닫기" onClick={dismissLoadNotice}><X size={18} aria-hidden /></IconButton>
        </div>
      )}
    </>
  );
}

export const BACKUP_REMIND_DAYS = 30;

export function needsBackupReminder(lastBackupAt: string | undefined, dismissedAt: string | undefined, hasData: boolean, now = new Date()): boolean {
  if (!hasData) return false;
  const since = (iso?: string) => (iso ? differenceInCalendarDays(now, parseISO(iso)) : Infinity);
  // 백업한 적이 없으면 처음 쓰기 시작한 날을 알 수 없으므로, 닫은 뒤 30일 동안은 다시 띄우지 않는다.
  return since(lastBackupAt) >= BACKUP_REMIND_DAYS && since(dismissedAt) >= BACKUP_REMIND_DAYS;
}

/** 사이드 패널 하단: 마지막 백업 후 30일이 지났을 때 */
export function BackupReminder() {
  const { data, dispatch } = usePlanner();
  const doExport = useExportBackup();
  const hasData = data.events.length > 0 || Object.keys(data.monthNotes).length > 0 || data.projects.length > 0;
  if (!needsBackupReminder(data.settings.lastBackupAt, data.settings.backupReminderDismissedAt, hasData)) return null;
  return (
    <div role="status" className="no-print rounded-[var(--radius-card)] border border-warn/40 bg-warn/10 p-3 text-sm">
      <div className="flex items-start gap-2">
        <TriangleAlert size={16} className="mt-0.5 shrink-0 text-warn" aria-hidden />
        <p className="flex-1">{data.settings.lastBackupAt ? `백업한 지 ${BACKUP_REMIND_DAYS}일이 지났어요.` : '아직 백업한 적이 없어요.'} 데이터는 이 브라우저에만 있어요.</p>
        <IconButton label="알림 닫기" className="size-9" onClick={() => dispatch({ type: 'SET_SETTINGS', patch: { backupReminderDismissedAt: new Date().toISOString() } })}>
          <X size={16} aria-hidden />
        </IconButton>
      </div>
      <Button variant="secondary" className="mt-2 w-full" onClick={doExport}>지금 백업하기</Button>
    </div>
  );
}
