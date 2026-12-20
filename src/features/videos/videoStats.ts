import type { DateStr, Video, VideoStatus } from '../../types';
import { diffDays } from '../../utils/date';

export const VIDEO_STATUSES: { id: VideoStatus; label: string }[] = [
  { id: 'idea', label: '아이디어' },
  { id: 'planned', label: '기획' },
  { id: 'script', label: '대본' },
  { id: 'filming', label: '촬영' },
  { id: 'editing', label: '편집' },
  { id: 'uploaded', label: '업로드 완료' },
];

export const statusLabel = (s: VideoStatus): string => VIDEO_STATUSES.find((x) => x.id === s)?.label ?? s;
export const statusIndex = (s: VideoStatus): number => VIDEO_STATUSES.findIndex((x) => x.id === s);

/** 제작 중(기획~편집) 단계에 이만큼 머물면 "멈춤"으로 알려 준다. 아이디어는 쌓아 두는 곳이라 제외. */
export const VIDEO_STALL_DAYS = 14;

export interface VideoFlags {
  /** 지금 단계에 머문 날 수 */
  daysInStage: number;
  stalled: boolean;
  /** 업로드 예정일까지 남은 날(음수면 지남). 업로드했으면 undefined */
  daysLeft?: number;
  overdue: boolean;
}

export function getVideoFlags(v: Video, today: DateStr): VideoFlags {
  const daysInStage = Math.max(0, diffDays(today, v.statusSince));
  const inProduction = v.status !== 'idea' && v.status !== 'uploaded';
  const daysLeft = v.status !== 'uploaded' && v.targetDate ? diffDays(v.targetDate, today) : undefined;
  return {
    daysInStage,
    stalled: inProduction && daysInStage >= VIDEO_STALL_DAYS,
    daysLeft,
    overdue: daysLeft !== undefined && daysLeft < 0,
  };
}

/** 영상이 놓일 날짜: 올렸으면 업로드일, 아니면 업로드 예정일 */
export const videoDate = (v: Video): DateStr | undefined => (v.status === 'uploaded' ? v.uploadedAt : v.targetDate);

export interface MonthVideoCount {
  month: number;
  planned: number; // 예정(아직 안 올림)
  uploaded: number;
}

/** 한 해의 월별 예정·업로드 수 */
export function monthlyCounts(videos: Video[], year: number): MonthVideoCount[] {
  const out = Array.from({ length: 12 }, (_, i) => ({ month: i + 1, planned: 0, uploaded: 0 }));
  for (const v of videos) {
    const d = videoDate(v);
    if (!d || !d.startsWith(`${year}-`)) continue;
    const m = Number(d.slice(5, 7)) - 1;
    if (v.status === 'uploaded') out[m].uploaded += 1;
    else out[m].planned += 1;
  }
  return out;
}

/** 이 사용자의 채널(교수님·교육자 대상 AI 교육)에 맞춘 예시 기준. 버튼으로 넣고 자유롭게 고친다. */
export const EXAMPLE_PRINCIPLES = [
  '교수님·교육자가 내일 수업에 바로 써 볼 수 있는가?',
  'AI가 답을 대신하지 않고 학생의 생각하는 힘을 키우는 방향인가?',
  '도구 사용법만이 아니라 "왜, 어떻게 가르칠지"가 담겼는가?',
  '실제 화면 시연이나 수업 예시가 있는가?',
  '저작권·개인정보·학습 윤리 주의점을 짚었는가?',
];
