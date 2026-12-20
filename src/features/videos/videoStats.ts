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

/** 어떤 주제의 채널에도 쓸 수 있는 예시 기준. 버튼으로 넣고 내 채널에 맞게 고친다. */
export const EXAMPLE_PRINCIPLES = [
  '시청자가 이 영상에서 얻어 갈 것이 분명한가?',
  '첫 30초 안에 영상의 핵심을 보여 주는가?',
  '내 채널의 주제·분위기와 맞는가?',
  '제목·썸네일이 실제 내용과 맞는가? (과장 금지)',
  '음악·이미지 저작권과 출연자 동의를 확인했는가?',
];
