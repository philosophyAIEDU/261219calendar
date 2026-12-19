import { useRef, useState } from 'react';
import { Download, Upload, AlertTriangle } from 'lucide-react';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { Button } from '../../components/Button';
import { exportBackup, readBackupFile } from '../../storage/backup';
import { createEmptyData } from '../../storage/defaults';
import { formatKo } from '../../utils/date';

export const DATA_WARNING = '브라우저 기록·사이트 데이터를 삭제하면 일정도 사라지므로 주기적으로 백업하세요.';

export function useExportBackup() {
  const { data, dispatch } = usePlanner();
  const { toast } = useUi();
  return () => {
    exportBackup(data);
    dispatch({ type: 'SET_SETTINGS', patch: { lastBackupAt: new Date().toISOString() } });
    toast('백업 파일을 내려받았어요.');
  };
}

export function BackupSection() {
  const { data, dispatch } = usePlanner();
  const { confirm, toast } = useUi();
  const fileRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState<string | null>(null);
  const doExport = useExportBackup();

  const onFile = async (file: File | undefined) => {
    setError(null);
    if (!file) return;
    const result = await readBackupFile(file);
    if (fileRef.current) fileRef.current.value = '';
    if (!result.ok) {
      setError(result.error);
      return;
    }
    const ok = await confirm('백업 가져오기', '현재 데이터를 덮어씁니다. 계속할까요?\n(지금 데이터가 필요하면 먼저 "백업 내보내기"를 하세요.)', [{ value: 'yes', label: '덮어쓰기', variant: 'danger' }]);
    if (!ok) return;
    dispatch({ type: 'REPLACE_ALL', data: result.data });
    toast('백업을 불러왔어요.');
  };

  const clearAll = async () => {
    const first = await confirm('모든 데이터 지우기', '일정, 메모, 프로젝트 등 모든 데이터를 지웁니다.\n되돌릴 수 없어요.', [{ value: 'yes', label: '계속', variant: 'danger' }]);
    if (!first) return;
    const second = await confirm('정말 지울까요?', '마지막 확인입니다. 정말 모든 데이터를 지울까요?', [{ value: 'yes', label: '모두 지우기', variant: 'danger' }]);
    if (!second) return;
    dispatch({ type: 'REPLACE_ALL', data: createEmptyData() });
    toast('모든 데이터를 지웠어요.');
  };

  return (
    <div className="space-y-3">
      <p className="flex items-start gap-2 rounded-[var(--radius-cell)] bg-warn/10 p-3 text-sm">
        <AlertTriangle size={18} className="mt-0.5 shrink-0 text-warn" aria-hidden />
        <span>
          데이터는 <strong>이 브라우저에만</strong> 저장되고 다른 기기·브라우저와 공유되지 않아요. {DATA_WARNING}
        </span>
      </p>
      <p className="text-sm text-text-sub">
        마지막 백업: {data.settings.lastBackupAt ? formatKo(data.settings.lastBackupAt.slice(0, 10), 'yyyy년 M월 d일') : '없음'}
      </p>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={doExport}>
          <Download size={16} aria-hidden /> 백업 내보내기
        </Button>
        <Button onClick={() => fileRef.current?.click()}>
          <Upload size={16} aria-hidden /> 백업 가져오기
        </Button>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" aria-label="백업 파일 선택" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {error && <p role="alert" className="rounded bg-holiday-bg px-3 py-2 text-sm text-holiday">{error}</p>}
      <Button variant="danger" onClick={clearAll}>모든 데이터 지우기</Button>
    </div>
  );
}
