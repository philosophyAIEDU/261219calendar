interface MonthMemoCellProps {
  month: number;
  value: string;
  goalDone: number;
  goalTotal: number;
  onChange: (v: string) => void;
}

/** 연력 오른쪽 월별 한 줄 메모(최대 40자). 비어 있으면 그 달 목표 달성률을 흐리게 보여 준다. */
export function MonthMemoCell({ month, value, goalDone, goalTotal, onChange }: MonthMemoCellProps) {
  const placeholder = goalTotal > 0 ? `목표 ${goalDone}/${goalTotal}` : '메모';
  return (
    <div role="gridcell" className="flex items-center border-b border-line bg-memo-col px-1">
      <input
        aria-label={`${month}월 메모`}
        className="min-h-9 w-full min-w-0 border-0 bg-transparent px-1 text-xs text-text placeholder:text-text-sub focus:outline-2 focus:outline-accent"
        value={value}
        maxLength={40}
        placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)}
        title={value || undefined}
      />
    </div>
  );
}
