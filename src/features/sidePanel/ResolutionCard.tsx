import type { MonthKey } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useMonthNote } from './useMonthNote';
import { Section } from './Section';

export function ResolutionCard({ month }: { month: MonthKey }) {
  const { dispatch } = usePlanner();
  const { resolution } = useMonthNote(month);
  return (
    <Section id="resolution" title="💬 이달의 다짐">
      <div className="memo-paper -rotate-[0.4deg] rounded-[var(--radius-cell)] border border-line px-3 py-1 shadow-[var(--shadow-card)]">
        <textarea
          aria-label="이달의 다짐"
          placeholder="예: 조급해하지 말고, 꾸준히."
          className="block min-h-[6.4em] w-full resize-y border-0 bg-transparent text-text italic"
          style={{ lineHeight: '1.6em' }}
          value={resolution}
          maxLength={500}
          onChange={(e) => dispatch({ type: 'SET_MONTH_TEXT', month, field: 'resolution', value: e.target.value })}
        />
      </div>
      <p className="mt-1 text-right text-xs text-text-sub">{resolution.length}/500</p>
    </Section>
  );
}

export function MonthReview({ month }: { month: MonthKey }) {
  const { dispatch } = usePlanner();
  const note = useMonthNote(month);
  return (
    <Section id="review" title="📝 월말 회고">
      <label className="block text-sm font-medium text-text-sub" htmlFor="review-good">이번 달 잘한 점</label>
      <textarea id="review-good" className="mb-2 min-h-16 w-full rounded-[var(--radius-cell)] border border-line bg-surface p-2" maxLength={500} value={note.reviewGood ?? ''} onChange={(e) => dispatch({ type: 'SET_MONTH_TEXT', month, field: 'reviewGood', value: e.target.value })} />
      <label className="block text-sm font-medium text-text-sub" htmlFor="review-bad">아쉬운 점</label>
      <textarea id="review-bad" className="min-h-16 w-full rounded-[var(--radius-cell)] border border-line bg-surface p-2" maxLength={500} value={note.reviewBad ?? ''} onChange={(e) => dispatch({ type: 'SET_MONTH_TEXT', month, field: 'reviewBad', value: e.target.value })} />
    </Section>
  );
}
