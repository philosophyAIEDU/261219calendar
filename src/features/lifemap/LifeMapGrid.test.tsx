import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LifeMapGrid, type LifeMapGridProps } from './LifeMapGrid';
import { buildHolidayMap, getHolidays } from '../holidays/getHolidays';
import { DEFAULT_CATEGORIES } from '../../data/defaultCategories';

const setup = (year: number, extra: Partial<LifeMapGridProps> = {}) => {
  const props: LifeMapGridProps = {
    year,
    dayMap: new Map(),
    holidayMap: buildHolidayMap(getHolidays(year, { includeAnniversaries: false })),
    categories: new Map(DEFAULT_CATEGORIES.map((c) => [c.id, c])),
    monthNotes: {},
    onOpenDay: vi.fn(),
    onOpenMonth: vi.fn(),
    onMemoChange: vi.fn(),
    ...extra,
  };
  render(<LifeMapGrid {...props} />);
  return props;
};

const rowOf = (month: number) => screen.getAllByRole('row')[month];

describe('LifeMapGrid', () => {
  it('12행 × 31열 + 메모 열', () => {
    setup(2027);
    expect(screen.getAllByRole('rowheader')).toHaveLength(12);
    expect(screen.getAllByRole('columnheader')).toHaveLength(1 + 31 + 1);
    // 각 행: 31칸 + 메모 1칸
    for (let m = 1; m <= 12; m++) expect(within(rowOf(m)).getAllByRole('gridcell')).toHaveLength(32);
  });

  it('2월 29~31일·4월 31일은 비활성, 윤년 2028년 2월 29일은 활성', () => {
    setup(2027);
    const feb = within(rowOf(2)).getAllByRole('gridcell');
    expect(feb.filter((c) => c.getAttribute('aria-disabled') === 'true')).toHaveLength(3);
    expect(feb[28]).toHaveClass('cell-disabled');
    const apr = within(rowOf(4)).getAllByRole('gridcell');
    expect(apr[30]).toHaveAttribute('aria-disabled', 'true');
  });

  it('윤년 2028년 2월 29일 활성', () => {
    setup(2028);
    const feb = within(rowOf(2)).getAllByRole('gridcell');
    expect(feb[28]).not.toHaveAttribute('aria-disabled');
    expect(feb[28]).toHaveAttribute('data-date', '2028-02-29');
    expect(feb.filter((c) => c.getAttribute('aria-disabled') === 'true')).toHaveLength(2);
  });

  it('토·일·공휴일 색과 공휴일 이름 표시', () => {
    setup(2027);
    const sat = screen.getByRole('gridcell', { name: /2027년 1월 2일 토요일/ });
    expect(within(sat).getByText('2')).toHaveClass('text-saturday');
    const sun = screen.getByRole('gridcell', { name: /2027년 1월 3일 일요일/ });
    expect(within(sun).getByText('3')).toHaveClass('text-holiday');
    const sub = screen.getByRole('gridcell', { name: /2027년 2월 9일 화요일, 대체공휴일\(설날\)/ });
    expect(sub).toHaveClass('bg-holiday-bg');
    expect(sub).toHaveAttribute('title', '대체공휴일(설날)');
    expect(within(sub).getByText('대체')).toHaveClass('text-holiday');
    expect(within(sub).getByText('9')).toHaveClass('text-holiday');
    const seollal = screen.getByRole('gridcell', { name: /2월 7일 일요일, 설날/ });
    expect(within(seollal).getByText('설날')).toBeInTheDocument();
  });

  it('월 숫자 클릭 → 해당 월 월간 보기', async () => {
    const props = setup(2027);
    await userEvent.click(screen.getByRole('button', { name: '3월 월간 보기로 이동' }));
    expect(props.onOpenMonth).toHaveBeenCalledWith('2027-03-01');
  });

  it('날짜 칸 클릭 → 그날 팝오버, 메모 열 입력', async () => {
    const props = setup(2027, { monthNotes: { '2027-05': { goals: [{ id: 'g', text: 'x', done: true }, { id: 'h', text: 'y', done: false }], todos: [], resolution: '', lifemapMemo: '' } } });
    await userEvent.click(screen.getByRole('gridcell', { name: /2027년 5월 5일/ }));
    expect(props.onOpenDay).toHaveBeenCalledWith('2027-05-05');
    expect(screen.getByLabelText('5월 메모')).toHaveAttribute('placeholder', '목표 1/2');
    await userEvent.type(screen.getByLabelText('1월 메모'), '새');
    expect(props.onMemoChange).toHaveBeenCalledWith('2027-01', '새');
  });
});
