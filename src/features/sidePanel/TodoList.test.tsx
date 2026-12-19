import { describe, expect, it } from 'vitest';
import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TodoList } from './TodoList';
import { makeData, renderWithProviders } from '../../test/renderWithProviders';

const items = () => within(screen.getByRole('list', { name: '할 일 목록' })).getAllByRole('listitem');

describe('TodoList', () => {
  it('추가 → 체크 → 순서 변경', async () => {
    renderWithProviders(<TodoList month="2027-01" />);
    const input = screen.getByLabelText('새 할 일');
    await userEvent.type(input, '연말정산 서류{Enter}');
    await userEvent.type(input, '치과 예약{Enter}');
    expect(items().map((li) => li.textContent)).toEqual([expect.stringContaining('연말정산'), expect.stringContaining('치과')]);

    await userEvent.click(screen.getByRole('checkbox', { name: '연말정산 서류 완료' }));
    expect(screen.getByRole('checkbox', { name: '연말정산 서류 완료' })).toBeChecked();

    await userEvent.click(screen.getByRole('button', { name: '치과 예약 위로' }));
    expect(items()[0]).toHaveTextContent('치과 예약');
  });

  it('완료 항목 숨기기', async () => {
    const data = makeData({
      monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [
        { id: 'a', text: '끝난 일', done: true, priority: 'normal', order: 0 },
        { id: 'b', text: '남은 일', done: false, priority: 'high', order: 1 },
      ] } },
    });
    renderWithProviders(<TodoList month="2027-01" />, data);
    expect(items()).toHaveLength(2);
    await userEvent.click(screen.getByRole('checkbox', { name: '완료 항목 숨기기' }));
    expect(items()).toHaveLength(1);
    expect(items()[0]).toHaveTextContent('남은 일');
  });

  it('미완료 할 일 다음 달로 넘기기', async () => {
    const data = makeData({
      monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [{ id: 'b', text: '남은 일', done: false, priority: 'high', order: 0 }] } },
    });
    renderWithProviders(<TodoList month="2027-01" />, data);
    await userEvent.click(screen.getByRole('button', { name: /다음 달로 넘기기/ }));
    expect(screen.getByText(/넘김/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /다음 달로 넘기기/ })).toBeDisabled();
  });
});
