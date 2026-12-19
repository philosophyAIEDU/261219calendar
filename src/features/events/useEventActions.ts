import { useCallback } from 'react';
import type { EventOccurrence } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';

type DeleteChoice = 'one' | 'future' | 'all';

/**
 * 일정 삭제 흐름: 확인 창 → 삭제 → 5초간 "실행 취소" 토스트.
 * 세 가지 삭제 방식 모두 원본 일정 1건만 바꾸므로, 실행 취소는 삭제 전 원본을 다시 넣으면 된다.
 */
export function useEventActions() {
  const { data, dispatch } = usePlanner();
  const { confirm, toast } = useUi();

  const deleteOccurrence = useCallback(
    async (occ: EventOccurrence): Promise<boolean> => {
      const original = data.events.find((e) => e.id === occ.event.id);
      if (!original) return false;
      let choice: DeleteChoice | null;
      if (original.repeat === 'none') {
        choice = await confirm<DeleteChoice>('일정 삭제', `"${original.title}" 일정을 삭제할까요?`, [
          { value: 'all', label: '삭제', variant: 'danger' },
        ]);
      } else {
        choice = await confirm<DeleteChoice>('반복 일정 삭제', `"${original.title}" 반복 일정을 어떻게 삭제할까요?`, [
          { value: 'one', label: '이 일정만', variant: 'secondary' },
          { value: 'future', label: '이후 모든 일정', variant: 'secondary' },
          { value: 'all', label: '전체', variant: 'danger' },
        ]);
      }
      if (!choice) return false;
      if (choice === 'one') dispatch({ type: 'DELETE_OCCURRENCE', id: original.id, date: occ.occurrenceDate });
      else if (choice === 'future') dispatch({ type: 'DELETE_FUTURE', id: original.id, fromDate: occ.occurrenceDate });
      else dispatch({ type: 'DELETE_EVENT', id: original.id });
      toast('일정을 삭제했어요.', {
        actionLabel: '실행 취소',
        onAction: () => dispatch({ type: 'UPSERT_EVENT', event: original }),
        duration: 5000,
      });
      return true;
    },
    [data.events, confirm, dispatch, toast],
  );

  return { deleteOccurrence };
}
