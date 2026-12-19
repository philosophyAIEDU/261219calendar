import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EventForm, validateDraft } from './EventForm';
import { DEFAULT_CATEGORIES } from '../../data/defaultCategories';

describe('EventForm', () => {
  it('종료일이 시작일보다 앞서면 저장되지 않고 안내', async () => {
    const onSave = vi.fn();
    render(<EventForm categories={DEFAULT_CATEGORIES} defaultDate="2027-01-10" onSave={onSave} onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/제목/), '여행');
    fireEvent.change(screen.getByLabelText('종료일'), { target: { value: '2027-01-08' } });
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('종료일이 시작일보다 앞설 수 없어요');
  });

  it('제목 없이 저장 불가', async () => {
    const onSave = vi.fn();
    render(<EventForm categories={DEFAULT_CATEGORIES} defaultDate="2027-01-10" onSave={onSave} onClose={() => {}} />);
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onSave).not.toHaveBeenCalled();
    expect(screen.getByRole('alert')).toHaveTextContent('제목');
  });

  it('정상 저장: 날짜는 문자열 그대로, ★ 주요 일정', async () => {
    const onSave = vi.fn();
    render(<EventForm categories={DEFAULT_CATEGORIES} defaultDate="2027-01-10" onSave={onSave} onClose={() => {}} />);
    await userEvent.type(screen.getByLabelText(/제목/), '엄마 생신');
    await userEvent.click(screen.getByRole('checkbox', { name: /주요 일정/ }));
    await userEvent.selectOptions(screen.getByLabelText('반복'), 'yearly');
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(onSave).toHaveBeenCalledWith(
      expect.objectContaining({ title: '엄마 생신', startDate: '2027-01-10', endDate: '2027-01-10', important: true, repeat: 'yearly' }),
    );
  });

  it('Esc로 닫기', async () => {
    const onClose = vi.fn();
    render(<EventForm categories={DEFAULT_CATEGORIES} defaultDate="2027-01-10" onSave={() => {}} onClose={onClose} />);
    await userEvent.keyboard('{Escape}');
    expect(onClose).toHaveBeenCalled();
  });

  it('validateDraft: 같은 날 종료 시각이 앞서면 오류', () => {
    expect(validateDraft({ title: 'a', startDate: '2027-01-01', endDate: '2027-01-01', allDay: false, startTime: '10:00', endTime: '09:00' })).toMatch(/시각/);
  });
});
