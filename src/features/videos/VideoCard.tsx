import { ChevronLeft, ChevronRight, Hourglass, Pencil } from 'lucide-react';
import type { DateStr, Principle, Video } from '../../types';
import { IconButton } from '../../components/Button';
import { shortLabel } from '../../utils/date';
import { getVideoFlags, statusLabel, VIDEO_STATUSES, statusIndex } from './videoStats';

interface VideoCardProps {
  video: Video;
  principles: Principle[];
  today: DateStr;
  onEdit: () => void;
  onMove: (dir: -1 | 1) => void;
}

/** 제작 보드의 영상 카드: 예정일 D-day, 방향성 점검 n/m, 멈춤 경고, 단계 이동 버튼 */
export function VideoCard({ video: v, principles, today, onEdit, onMove }: VideoCardProps) {
  const f = getVideoFlags(v, today);
  const idx = statusIndex(v.status);
  const kept = v.checks.filter((id) => principles.some((p) => p.id === id)).length;
  const prev = VIDEO_STATUSES[idx - 1];
  const next = VIDEO_STATUSES[idx + 1];

  return (
    <article
      aria-label={v.title}
      className={`rounded-[var(--radius-cell)] border bg-surface p-2 shadow-[var(--shadow-card)] ${f.overdue || f.stalled ? 'border-warn/60' : 'border-line'}`}
    >
      <button type="button" onClick={onEdit} className="group block w-full text-left">
        {v.series && <span className="mb-0.5 inline-block rounded bg-accent-soft px-1.5 text-[11px] font-medium text-accent">{v.series}</span>}
        <span className="flex items-start gap-1">
          <strong className="min-w-0 flex-1 text-sm leading-snug break-keep">{v.title}</strong>
          <Pencil size={14} className="mt-0.5 shrink-0 text-text-sub opacity-0 group-hover:opacity-100" aria-hidden />
        </span>
      </button>
      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-text-sub">
        {v.targetDate && (
          <span className={f.overdue ? 'font-semibold text-warn' : ''}>
            {shortLabel(v.targetDate)}{' '}
            {f.daysLeft !== undefined && (f.daysLeft === 0 ? 'D-day' : f.daysLeft > 0 ? `D-${f.daysLeft}` : `${-f.daysLeft}일 지남`)}
          </span>
        )}
        {principles.length > 0 && (
          <span title="방향성 점검: 지킨 기준 수" className={kept === principles.length ? 'font-semibold text-done' : ''}>
            기준 {kept}/{principles.length}
          </span>
        )}
        {f.stalled && (
          <span className="inline-flex items-center gap-0.5 font-semibold text-warn">
            <Hourglass size={12} aria-hidden /> {f.daysInStage}일째 {statusLabel(v.status)}
          </span>
        )}
      </div>
      <div className="mt-1 flex justify-between">
        {prev ? (
          <IconButton label={`${prev.label} 단계로 되돌리기`} onClick={() => onMove(-1)}>
            <ChevronLeft size={16} aria-hidden />
          </IconButton>
        ) : (
          <span />
        )}
        {next && (
          <button
            type="button"
            onClick={() => onMove(1)}
            className={`inline-flex min-h-11 items-center gap-0.5 rounded-[var(--radius-cell)] px-2 text-xs font-semibold ${
              next.id === 'uploaded' ? 'bg-done text-on-accent hover:opacity-90' : 'text-accent hover:bg-hover'
            }`}
          >
            {next.id === 'uploaded' ? '업로드 완료!' : `${next.label} 단계로`} <ChevronRight size={14} aria-hidden />
          </button>
        )}
      </div>
    </article>
  );
}
