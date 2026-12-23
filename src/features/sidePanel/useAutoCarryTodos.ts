import { useEffect, useRef, useState } from 'react';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import { countCarryable } from '../../state/plannerReducer';
import { newId } from '../../utils/id';
import { toMonthKey, todayStr } from '../../utils/date';

/**
 * 달이 바뀌면(앱을 열 때, 창으로 돌아올 때, 켜 둔 채 자정을 넘길 때) 지난 달들에 남은
 * 미완료 할 일을 이번 달로 저절로 가져온다. 지난 달에는 "→ ○월로 넘어감" 표시가 남는다.
 */
export function useAutoCarryTodos() {
  const { data, dispatch } = usePlanner();
  const { toast } = useUi();
  const [month, setMonth] = useState(() => toMonthKey(todayStr()));
  const dataRef = useRef(data);
  const handled = useRef<string | null>(null);
  dataRef.current = data;

  useEffect(() => {
    const check = () => setMonth(toMonthKey(todayStr()));
    const onVisible = () => document.visibilityState === 'visible' && check();
    window.addEventListener('focus', check);
    document.addEventListener('visibilitychange', onVisible);
    const timer = window.setInterval(check, 10 * 60 * 1000);
    return () => {
      window.removeEventListener('focus', check);
      document.removeEventListener('visibilitychange', onVisible);
      window.clearInterval(timer);
    };
  }, []);

  useEffect(() => {
    if (handled.current === month) return;
    handled.current = month;
    const n = countCarryable(dataRef.current, month);
    if (n === 0) return;
    dispatch({ type: 'AUTO_CARRY_TODOS', currentMonth: month, makeId: () => newId('todo') });
    toast(`지난달에 끝내지 못한 할 일 ${n}개를 ${Number(month.slice(5))}월로 가져왔어요.`, { duration: 7000 });
  }, [month, dispatch, toast]);
}
