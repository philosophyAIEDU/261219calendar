import { describe, expect, it } from 'vitest';
import { fireEvent, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { TodoList } from './TodoList';
import { DoneLogDialog } from './DoneLogDialog';
import { useUi } from '../../state/UiContext';
import { usePlanner } from '../../state/PlannerContext';
import { useAutoCarryTodos } from './useAutoCarryTodos';
import { toMonthKey, todayStr } from '../../utils/date';

function WithDialog({ month }: { month: string }) {
  const ui = useUi();
  return (
    <>
      <TodoList month={month} />
      {ui.dialog === 'done' && <DoneLogDialog />}
    </>
  );
}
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
    await userEvent.click(screen.getByRole('button', { name: /지금 다음 달로 넘기기/ }));
    expect(screen.getByText(/2월로 넘어감/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /지금 다음 달로 넘기기/ })).toBeDisabled();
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
    await userEvent.click(screen.getByRole('button', { name: '치과 고치기' }));
    fireEvent.change(screen.getByLabelText('할 일 날짜'), { target: { value: '2027-01-20' } });
    fireEvent.change(screen.getByLabelText('할 일 시작 시간'), { target: { value: '15:00' } });
    fireEvent.change(screen.getByLabelText('할 일 끝나는 시간'), { target: { value: '16:00' } });
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(items()[0]).toHaveTextContent('1/20(수)15:00~16:00');
  });

  it('할 일을 다시 고치고, 장소·할 내용·준비할 것·메모를 적는다', async () => {
    const data = makeData({
      monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [{ id: 'a', text: '수업 준비', done: false, priority: 'normal', order: 0 }] } },
    });
    renderWithProviders(<TodoList month="2027-01" />, data);
    await userEvent.click(screen.getByRole('button', { name: '수업 준비' }));
    const title = screen.getByLabelText('할 일');
    await userEvent.clear(title);
    await userEvent.type(title, '3주차 수업 준비');
    await userEvent.type(screen.getByLabelText('장소'), '본관 302호');
    await userEvent.type(screen.getByLabelText('할 내용 · 커리큘럼'), '1. 도입{Enter}2. 실습');
    await userEvent.type(screen.getByLabelText('새 준비물'), '발표 자료{Enter}');
    await userEvent.type(screen.getByLabelText('새 준비물'), '유인물 20부{Enter}');
    await userEvent.type(screen.getByLabelText('메모'), '과제 공지');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));

    expect(items()[0]).toHaveTextContent('3주차 수업 준비');
    expect(items()[0]).toHaveTextContent('본관 302호');
    expect(items()[0]).toHaveTextContent('준비 0/2');
    await userEvent.click(screen.getByRole('button', { name: '3주차 수업 준비 자세히 보기' }));
    expect(screen.getByText(/1\. 도입/)).toBeInTheDocument();
    expect(screen.getByText('과제 공지')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: '발표 자료 준비됨' }));
    expect(items()[0]).toHaveTextContent('준비 1/2');
  });

  it('새 할 일을 자세히 적기로 추가한다', async () => {
    renderWithProviders(<TodoList month="2027-01" />);
    await userEvent.type(screen.getByLabelText('새 할 일'), '특강');
    await userEvent.click(screen.getByRole('button', { name: /자세히 적기/ }));
    expect(screen.getByLabelText('할 일')).toHaveValue('특강');
    await userEvent.type(screen.getByLabelText('장소'), '시청 대강당');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(items()).toHaveLength(1);
    expect(items()[0]).toHaveTextContent('시청 대강당');
    expect(screen.getByLabelText('새 할 일')).toHaveValue('');
  });

  it('체크하면 완료한 날이 남고, 한 일 모아보기에서 다시 볼 수 있다', async () => {
    const data = makeData({
      monthNotes: { '2027-01': { goals: [], resolution: '', lifemapMemo: '', todos: [
        { id: 'a', text: '강의안 쓰기', done: false, priority: 'normal', order: 0, place: '연구실', plan: '1장 정리' },
        { id: 'b', text: '남은 일', done: false, priority: 'normal', order: 1 },
      ] } },
    });
    renderWithProviders(<WithDialog month="2027-01" />, data);
    await userEvent.click(screen.getByRole('checkbox', { name: '강의안 쓰기 완료' }));
    expect(items()[0]).toHaveTextContent('완료');
    await userEvent.click(screen.getByRole('button', { name: /한 일 모아보기/ }));
    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText('강의안 쓰기')).toBeInTheDocument();
    expect(within(dialog).queryByText('남은 일')).not.toBeInTheDocument();
    await userEvent.click(within(dialog).getByRole('button', { name: '강의안 쓰기 자세히 보기' }));
    expect(within(dialog).getByText('1장 정리')).toBeInTheDocument();
  });

  it('달이 바뀌면 지난달 미완료 할 일이 저절로 이번 달로 넘어온다', () => {
    const now = toMonthKey(todayStr());
    function Probe() {
      useAutoCarryTodos();
      const { data } = usePlanner();
      return <p>{(data.monthNotes[now]?.todos ?? []).map((t) => `${t.text}/${t.carriedFrom}/${t.place}`).join(',')}</p>;
    }
    const data = makeData({
      monthNotes: { '2020-03': { goals: [], resolution: '', lifemapMemo: '', todos: [
        { id: 'a', text: '못 끝낸 일', done: false, priority: 'normal', order: 0, place: '도서관' },
        { id: 'b', text: '끝낸 일', done: true, priority: 'normal', order: 1 },
      ] } },
    });
    renderWithProviders(<Probe />, data);
    expect(screen.getByText('못 끝낸 일/2020-03/도서관')).toBeInTheDocument();
  });
});
