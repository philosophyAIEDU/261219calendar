import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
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

  it('할 일에 날짜와 시작·끝나는 시간을 정한다', async () => {
    renderWithProviders(<TodoList month="2027-01" />);
    expect(screen.getByLabelText('새 할 일 시작 시간')).toBeDisabled(); // 날짜가 먼저
    fireEvent.change(screen.getByLabelText('새 할 일 날짜'), { target: { value: '2027-01-15' } });
    fireEvent.change(screen.getByLabelText('새 할 일 시작 시간'), { target: { value: '10:00' } });
    fireEvent.change(screen.getByLabelText('새 할 일 끝나는 시간'), { target: { value: '11:30' } });
    await userEvent.type(screen.getByLabelText('새 할 일'), '원고 3쪽 쓰기{Enter}');
    expect(items()[0]).toHaveTextContent('1/15(금)');
    expect(items()[0]).toHaveTextContent('10:00~11:30');
  });

  it('끝나는 시간이 시작보다 앞서면 추가하지 않는다', async () => {
    renderWithProviders(<TodoList month="2027-01" />);
    fireEvent.change(screen.getByLabelText('새 할 일 날짜'), { target: { value: '2027-01-15' } });
    fireEvent.change(screen.getByLabelText('새 할 일 시작 시간'), { target: { value: '14:00' } });
    fireEvent.change(screen.getByLabelText('새 할 일 끝나는 시간'), { target: { value: '13:00' } });
    await userEvent.type(screen.getByLabelText('새 할 일'), '회의 준비{Enter}');
    expect(screen.getByRole('alert')).toHaveTextContent('끝나는 시간');
    expect(within(screen.getByRole('list', { name: '할 일 목록' })).queryAllByRole('listitem')).toHaveLength(0);
  });

  it('이미 있는 할 일의 시간을 나중에 정한다', async () => {
    const data = makeData({
      monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [{ id: 'a', text: '치과', done: false, priority: 'normal', order: 0 }] } },
    });
    renderWithProviders(<TodoList month="2027-01" />, data);
    await userEvent.click(screen.getByRole('button', { name: '치과 날짜·시간 정하기' }));
    fireEvent.change(screen.getByLabelText('치과 날짜'), { target: { value: '2027-01-20' } });
    fireEvent.change(screen.getByLabelText('치과 시작 시간'), { target: { value: '15:00' } });
    fireEvent.change(screen.getByLabelText('치과 끝나는 시간'), { target: { value: '16:00' } });
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(items()[0]).toHaveTextContent('1/20(수)15:00~16:00');
  });
});
