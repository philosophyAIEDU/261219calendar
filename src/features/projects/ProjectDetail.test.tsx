import { describe, expect, it } from 'vitest';
import { fireEvent, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectDetail } from './ProjectDetail';
import { makeData, renderWithProviders } from '../../test/renderWithProviders';
import { usePlanner } from '../../state/PlannerContext';
import type { Project } from '../../types';

const project: Project = {
  id: 'p', name: '책', color: '#3D5A80', startDate: '2027-01-01', status: 'active', createdAt: '', updatedAt: '',
  stages: [{ id: 's', title: '초고', done: false, tasks: [{ id: 't', text: '1장 쓰기', done: false }] }],
  logs: [],
};

function Live() {
  const { data } = usePlanner();
  return <ProjectDetail project={data.projects[0]} />;
}

describe('ProjectDetail — 할 일 시간', () => {
  it('프로젝트 할 일에 날짜와 시작·끝나는 시간을 정한다', async () => {
    renderWithProviders(<Live />, makeData({ projects: [project] }));
    await userEvent.click(screen.getByRole('button', { name: '1장 쓰기 날짜·시간 정하기' }));
    fireEvent.change(screen.getByLabelText('1장 쓰기 날짜'), { target: { value: '2027-01-12' } });
    fireEvent.change(screen.getByLabelText('1장 쓰기 시작 시간'), { target: { value: '20:00' } });
    fireEvent.change(screen.getByLabelText('1장 쓰기 끝나는 시간'), { target: { value: '19:00' } });
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByRole('alert')).toHaveTextContent('끝나는 시간');
    fireEvent.change(screen.getByLabelText('1장 쓰기 끝나는 시간'), { target: { value: '22:00' } });
    await userEvent.click(screen.getByRole('button', { name: '저장' }));
    expect(screen.getByText('20:00~22:00')).toBeInTheDocument();
  });
});
