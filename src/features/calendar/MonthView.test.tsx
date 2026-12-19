import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MonthView } from './MonthView';
import { DayPopover } from './DayPopover';
import { makeData, renderWithProviders } from '../../test/renderWithProviders';
import { useUi } from '../../state/UiContext';
import type { PlannerEvent } from '../../types';

const ev = (id: string, title: string, date: string, extra: Partial<PlannerEvent> = {}): PlannerEvent => ({
  id, title, startDate: date, endDate: date, allDay: true, categoryId: 'work', important: false, showDday: false,
  repeat: 'none', createdAt: '', updatedAt: '', ...extra,
});

function WithPopover() {
  const { dayPopover } = useUi();
  return dayPopover ? <DayPopover date={dayPopover} /> : null;
}

describe('MonthView', () => {
  const data = makeData({
    events: [
      ev('a', '회의 A', '2027-01-05'),
      ev('b', '회의 B', '2027-01-05'),
      ev('c', '회의 C', '2027-01-05'),
      ev('d', '회의 D', '2027-01-05'),
      ev('s', '엄마 생신', '2027-01-09', { important: true }),
    ],
  });

  it('6주 그리드와 날짜별 aria-label', () => {
    renderWithProviders(<MonthView monthKey="2027-01" weekStartsOn={0} />, data);
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getAllByRole('gridcell')).toHaveLength(42);
    expect(screen.getByRole('gridcell', { name: /2027년 1월 5일 화요일.*일정 4개/ })).toBeInTheDocument();
  });

  it('일정은 최대 3개, 넘치면 "+N개" → 팝오버', async () => {
    renderWithProviders(
      <>
        <MonthView monthKey="2027-01" weekStartsOn={0} />
        <WithPopover />
      </>,
      data,
    );
    const cell = screen.getByRole('gridcell', { name: /1월 5일/ });
    expect(within(cell).getAllByRole('button', { name: /회의/ })).toHaveLength(3);
    const more = within(cell).getByRole('button', { name: /1개 더 보기/ });
    expect(more).toHaveTextContent('+1개');
    await userEvent.click(more);
    const dialog = screen.getByRole('dialog', { name: /2027년 1월 5일/ });
    expect(within(dialog).getByText('회의 D')).toBeInTheDocument();
  });

  it('주요 일정은 ★ 표시', () => {
    renderWithProviders(<MonthView monthKey="2027-01" weekStartsOn={0} />, data);
    expect(screen.getByRole('button', { name: /주요 일정 엄마 생신/ })).toHaveClass('font-bold');
  });

  it('공휴일 이름을 빨간 글씨로 표시, 기념일은 회색', () => {
    renderWithProviders(<MonthView monthKey="2027-02" weekStartsOn={0} />, data);
    const seollal = screen.getByRole('gridcell', { name: /2월 9일.*대체공휴일\(설날\)/ });
    expect(within(seollal).getAllByText(/대체/)[0].closest('span.text-holiday')).not.toBeNull();
    const valentine = screen.getByRole('gridcell', { name: /2월 14일.*밸런타인데이/ });
    const anniv = within(valentine).getByText('밸런타인데이');
    expect(anniv).toHaveClass('text-text-sub');
    expect(anniv).not.toHaveClass('text-holiday');
  });

  it('월요일 시작 설정', () => {
    renderWithProviders(<MonthView monthKey="2027-01" weekStartsOn={1} />, data);
    expect(screen.getAllByRole('columnheader')[0]).toHaveTextContent('월');
  });
});
