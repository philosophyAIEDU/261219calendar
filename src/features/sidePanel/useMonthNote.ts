import type { MonthKey, MonthNote } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { emptyMonthNote } from '../../storage/defaults';

const EMPTY = emptyMonthNote();

export function useMonthNote(month: MonthKey): MonthNote {
  const { data } = usePlanner();
  return data.monthNotes[month] ?? EMPTY;
}
