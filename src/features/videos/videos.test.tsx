import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { plannerReducer } from '../../state/plannerReducer';
import { createEmptyData } from '../../storage/defaults';
import { isPlannerData } from '../../storage/validate';
import { makeData, renderWithProviders } from '../../test/renderWithProviders';
import { searchPlanner } from '../search/useSearch';
import type { PlannerData, Video } from '../../types';
import { getVideoFlags, monthlyCounts } from './videoStats';
import { safeUrl } from './VideoForm';
import { VideosView } from './VideosView';

const vid = (p: Partial<Video> = {}): Video => ({
  id: 'v1', title: '첫 영상 만들기', status: 'planned', statusSince: '2027-01-01', checks: [], createdAt: '', updatedAt: '', ...p,
});

describe('영상 — 상태 관리', () => {
  it('단계를 옮기면 그날부터 머문 날을 세고, 업로드 완료로 옮기면 업로드일이 채워진다', () => {
    let s = plannerReducer(createEmptyData(), { type: 'UPSERT_VIDEO', video: vid() });
    s = plannerReducer(s, { type: 'SET_VIDEO_STATUS', id: 'v1', status: 'script', today: '2027-01-10' });
    expect(s.videos[0]).toMatchObject({ status: 'script', statusSince: '2027-01-10', uploadedAt: undefined });
    s = plannerReducer(s, { type: 'SET_VIDEO_STATUS', id: 'v1', status: 'uploaded', today: '2027-01-20' });
    expect(s.videos[0]).toMatchObject({ status: 'uploaded', uploadedAt: '2027-01-20' });
    s = plannerReducer(s, { type: 'SET_VIDEO_STATUS', id: 'v1', status: 'editing', today: '2027-01-21' });
    expect(s.videos[0].uploadedAt).toBeUndefined();
  });

  it('기준을 지우면 영상의 체크에서도 빠지고, 순서를 바꿀 수 있다', () => {
    let s = createEmptyData();
    s = plannerReducer(s, { type: 'ADD_PRINCIPLE', principle: { id: 'a', text: '얻어 갈 것이 분명한가' } });
    s = plannerReducer(s, { type: 'ADD_PRINCIPLE', principle: { id: 'b', text: '윤리 주의점' } });
    s = plannerReducer(s, { type: 'UPSERT_VIDEO', video: vid({ checks: ['a', 'b'] }) });
    s = plannerReducer(s, { type: 'MOVE_PRINCIPLE', id: 'b', direction: -1 });
    expect(s.channel.principles.map((p) => p.id)).toEqual(['b', 'a']);
    s = plannerReducer(s, { type: 'DELETE_PRINCIPLE', id: 'a' });
    expect(s.videos[0].checks).toEqual(['b']);
  });

  it('연간 목표는 해마다 따로 저장된다', () => {
    let s = plannerReducer(createEmptyData(), { type: 'SET_VIDEO_YEAR_GOAL', year: '2027', patch: { targetCount: 24 } });
    s = plannerReducer(s, { type: 'SET_VIDEO_YEAR_GOAL', year: '2027', patch: { focus: '입문 시리즈' } });
    expect(s.channel.yearGoals['2027']).toEqual({ targetCount: 24, focus: '입문 시리즈' });
    expect(s.channel.yearGoals['2028']).toBeUndefined();
  });

  it('멈춤·지남 표시와 월별 집계', () => {
    expect(getVideoFlags(vid({ statusSince: '2027-01-01', targetDate: '2027-01-10' }), '2027-01-15')).toMatchObject({
      daysInStage: 14, stalled: true, overdue: true, daysLeft: -5,
    });
    expect(getVideoFlags(vid({ status: 'idea', statusSince: '2026-01-01' }), '2027-01-15').stalled).toBe(false);
    const counts = monthlyCounts(
      [vid({ targetDate: '2027-03-02' }), vid({ id: 'v2', status: 'uploaded', uploadedAt: '2027-03-05', targetDate: '2027-02-01' }), vid({ id: 'v3', targetDate: '2028-03-01' })],
      2027,
    );
    expect(counts[2]).toEqual({ month: 3, planned: 1, uploaded: 1 });
    expect(counts[1].planned).toBe(0);
  });

  it('주소는 http(s)만 허용한다', () => {
    expect(safeUrl('https://youtu.be/abc')).toBe('https://youtu.be/abc');
    expect(safeUrl('javascript:alert(1)')).toBeUndefined();
  });

  it('검증: 영상·채널 데이터가 맞아야 불러온다', () => {
    const ok: PlannerData = { ...createEmptyData(), videos: [vid()], channel: { mission: 'm', audience: '', principles: [{ id: 'a', text: 't' }], yearGoals: { '2027': { targetCount: 3, focus: '' } } } };
    expect(isPlannerData(ok)).toBe(true);
    expect(isPlannerData({ ...ok, videos: [{ ...vid(), status: 'done' }] })).toBe(false);
    expect(isPlannerData({ ...ok, channel: { ...ok.channel, principles: [{ id: 1 }] } })).toBe(false);
  });

  it('검색에 영상과 채널 기준이 나온다', () => {
    const data = makeData({ videos: [vid({ series: '입문 시리즈' })], channel: { mission: '', audience: '', principles: [{ id: 'a', text: '입문자도 따라 하는가' }], yearGoals: {} } });
    expect(searchPlanner(data, '입문').map((r) => r.kind)).toEqual(['video', 'principle']);
  });
});

describe('VideosView', () => {
  it('아이디어를 적고, 단계를 옮겨 업로드하면 올린 영상에 쌓인다', async () => {
    renderWithProviders(<VideosView />);
    await userEvent.type(screen.getByLabelText('영상 아이디어 빠르게 적기'), '편집 프로그램 비교{Enter}');
    const idea = screen.getByRole('region', { name: '아이디어 1편' });
    expect(within(idea).getByText('편집 프로그램 비교')).toBeInTheDocument();
    for (const step of ['기획 단계로', '대본 단계로', '촬영 단계로', '편집 단계로', '업로드 완료!']) {
      await userEvent.click(screen.getByRole('button', { name: new RegExp(step) }));
    }
    const archive = screen.getByRole('region', { name: /에 올린 영상 \(1\)/ });
    expect(within(archive).getByText('편집 프로그램 비교')).toBeInTheDocument();
  });

  it('예시 기준을 넣고 미션을 적는다', async () => {
    renderWithProviders(<VideosView />);
    await userEvent.click(screen.getByRole('button', { name: '예시 기준 넣기' }));
    expect(screen.getByLabelText('기준 1')).toHaveValue('시청자가 이 영상에서 얻어 갈 것이 분명한가?');
    fireEvent.change(screen.getByLabelText('이 채널이 존재하는 이유 (미션)'), { target: { value: '누구나 따라 하는 요리' } });
    expect(screen.getByLabelText('이 채널이 존재하는 이유 (미션)')).toHaveValue('누구나 따라 하는 요리');
  });

  it('영상 폼에서 기준을 체크해 저장하면 카드에 n/m이 보인다', async () => {
    renderWithProviders(
      <VideosView />,
      makeData({ channel: { mission: '', audience: '', principles: [{ id: 'a', text: '핵심이 분명한가' }, { id: 'b', text: '저작권 확인' }], yearGoals: {} } }),
    );
    await userEvent.click(screen.getByRole('button', { name: /만들 영상 추가/ }));
    await userEvent.type(screen.getByLabelText('영상 제목 (가제)'), '여행 브이로그');
    await userEvent.click(screen.getByRole('checkbox', { name: '핵심이 분명한가' }));
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    const card = screen.getByRole('article', { name: '여행 브이로그' });
    expect(within(card).getByText('기준 1/2')).toBeInTheDocument();
  });
});
