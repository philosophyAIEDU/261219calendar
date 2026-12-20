import type { MonthKey } from '../../types';
import { TodaySummary } from './TodaySummary';
import { GoalList } from './GoalList';
import { TodoList } from './TodoList';
import { MonthReview, ResolutionCard } from './ResolutionCard';
import { ProjectSummary } from '../projects/ProjectSummary';
import { ChannelSummary } from '../videos/ChannelSummary';
import { BackupReminder } from '../../components/Banners';

export function SidePanel({ month }: { month: MonthKey }) {
  return (
    <aside aria-label={`${Number(month.slice(5))}월 메모`} className="space-y-4">
      <div className="no-print">
        <TodaySummary />
      </div>
      <div className="no-print">
        <ProjectSummary />
      </div>
      <div className="no-print">
        <ChannelSummary month={month} />
      </div>
      <GoalList month={month} />
      <TodoList month={month} />
      <ResolutionCard month={month} />
      <div className="no-print">
        <MonthReview month={month} />
      </div>
      <BackupReminder />
    </aside>
  );
}
