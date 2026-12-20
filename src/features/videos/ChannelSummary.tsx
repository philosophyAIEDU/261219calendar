import { useMemo } from 'react';
import type { MonthKey } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { shortLabel, todayStr } from '../../utils/date';
import { Section } from '../sidePanel/Section';
import { videoDate } from './videoStats';

/** 사이드 패널용: 채널 미션 한 줄, 이 달 업로드·예정 수, 다음 업로드 */
export function ChannelSummary({ month }: { month: MonthKey }) {
  const { data } = usePlanner();
  const { setView } = useUi();
  const today = todayStr();
  const { mission, principles } = data.channel;
  const { uploaded, planned, next } = useMemo(() => {
    const inMonth = data.videos.filter((v) => videoDate(v)?.startsWith(month));
    return {
      uploaded: inMonth.filter((v) => v.status === 'uploaded').length,
      planned: inMonth.filter((v) => v.status !== 'uploaded').length,
      next: data.videos
        .filter((v) => v.status !== 'uploaded' && v.status !== 'idea' && v.targetDate && v.targetDate >= today)
        .sort((a, b) => (a.targetDate ?? '').localeCompare(b.targetDate ?? ''))[0],
    };
  }, [data.videos, month, today]);

  if (!mission && data.videos.length === 0 && principles.length === 0) {
    return (
      <Section id="channel" title="🎬 채널 방향">
        <button type="button" className="min-h-11 text-left text-sm text-accent underline" onClick={() => setView('videos')}>
          올릴 영상과 채널의 방향을 적어 두세요 →
        </button>
      </Section>
    );
  }

  return (
    <Section id="channel" title="🎬 채널 방향">
      <button type="button" onClick={() => setView('videos')} className="block w-full space-y-1 rounded-[var(--radius-cell)] p-1 text-left hover:bg-hover">
        {mission && <span className="memo-paper block rounded px-2 text-sm font-semibold">{mission}</span>}
        {principles.length > 0 && <span className="block text-xs text-text-sub">꼭 지킬 기준 {principles.length}가지 · 영상마다 점검</span>}
        <span className="block text-sm">
          {Number(month.slice(5))}월: <strong className="text-done">{uploaded}편 올림</strong>
          {planned > 0 && <span className="text-text-sub"> · 예정 {planned}편</span>}
        </span>
        {next?.targetDate && (
          <span className="block truncate text-xs text-text-sub">
            다음 업로드 {shortLabel(next.targetDate)}: {next.title}
          </span>
        )}
      </button>
    </Section>
  );
}
