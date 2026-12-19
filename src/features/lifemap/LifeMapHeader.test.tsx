import { describe, expect, it } from 'vitest';
import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { LifeMapView } from './LifeMapView';
import { renderWithProviders } from '../../test/renderWithProviders';
import { STORAGE_KEY } from '../../storage/defaults';

describe('LifeMapHeader', () => {
  it('인라인 편집 후 자동 저장', async () => {
    renderWithProviders(<LifeMapView year={2027} />);
    expect(screen.getAllByText('LIFE MAP').length).toBeGreaterThan(0);
    // 처음에는 머리 영역이 접혀 한 줄 요약만 보인다
    const toggle = screen.getByRole('button', { name: /올해 목표 펼쳐서 쓰기/ });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(screen.getByRole('button', { name: '접기' })).toHaveAttribute('aria-expanded', 'true');
    await userEvent.type(screen.getByLabelText(/My one Word/), '꾸준함');
    await userEvent.type(screen.getByLabelText(/My Goal/), '건강');
    await userEvent.type(screen.getByLabelText('실천 계획 2'), '독서');
    expect(screen.getByLabelText(/My one Word/)).toHaveValue('꾸준함');
    // 300ms 디바운스 저장
    await new Promise((r) => setTimeout(r, 400));
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)!);
    expect(saved.yearNotes['2027']).toEqual({ oneWord: '꾸준함', goal: '건강', actionPlan: ['', '독서', '', '', ''] });
    // 접으면 요약 줄에 입력한 값이 보인다
    await userEvent.click(screen.getByRole('button', { name: '접기' }));
    expect(screen.getByText('꾸준함', { selector: 'dd' })).toBeInTheDocument();
    expect(screen.getByText('1/5줄')).toBeInTheDocument();
  });

  it('올해의 한 단어는 최대 20자', () => {
    renderWithProviders(<LifeMapView year={2027} />);
    expect(screen.getByLabelText(/My one Word/)).toHaveAttribute('maxLength', '20');
  });

  it('계산값 연도는 안내 표시', () => {
    renderWithProviders(<LifeMapView year={2029} />);
    expect(screen.getByText('※ 공식 발표 전 계산값')).toBeInTheDocument();
  });
});
