import { Check, Flag } from 'lucide-react';
import type { DateStr, Project } from '../../types';
import { addDaysStr, diffDays, longLabel, todayStr } from '../../utils/date';
import { isStageDone, type ProjectStats } from './projectStats';
import { startOfWeek } from 'date-fns';
import { toDate, toDateStr } from '../../utils/date';

/** 진행 링: 가운데 %와, 다 끝나면 깃발. 링 색은 프로젝트 색, 완주하면 완료 색. */
export function ProgressRing({ ratio, color, size = 72, done = false, label }: { ratio: number; color: string; size?: number; done?: boolean; label: string }) {
  const stroke = size >= 60 ? 7 : 5;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = Math.round(ratio * 100);
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label} 진행률 ${pct}%`}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-line)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={done ? 'var(--color-done)' : color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - ratio)}
          className="transition-[stroke-dashoffset] duration-500"
        />
      </svg>
      <span className="absolute inset-0 flex items-center justify-center">
        {done ? (
          <Flag size={size * 0.36} className="text-done" fill="currentColor" aria-hidden />
        ) : (
          <span className={`tabular font-bold ${size >= 60 ? 'text-lg' : 'text-xs'}`}>{pct}%</span>
        )}
      </span>
    </div>
  );
}

/**
 * 단계 표시줄: 끝난 단계는 채운 원, 지금 단계는 굵은 테두리, 맨 끝엔 결승선 깃발.
 * "어디까지 왔고 결승선이 얼마나 남았는지"를 한눈에 보여 주는 것이 목적.
 */
export function StageStepper({ project, stats, compact = false }: { project: Project; stats: ProjectStats; compact?: boolean }) {
  const finished = project.status === 'done';
  return (
    <ol className="flex w-full items-start" aria-label={`단계 ${stats.stagesTotal}개 중 ${stats.stagesDone}개 완료`}>
      {project.stages.map((s, i) => {
        const done = isStageDone(s);
        const current = !finished && i === stats.currentStageIndex;
        return (
          <li key={s.id} className="flex min-w-0 flex-1 flex-col items-center" aria-current={current ? 'step' : undefined}>
            <div className="flex w-full items-center">
              <span
                className="h-0.5 flex-1"
                style={{ background: i === 0 ? 'transparent' : isStageDone(project.stages[i - 1]) ? project.color : 'var(--color-line)' }}
                aria-hidden
              />
              <span
                className={`flex shrink-0 items-center justify-center rounded-full border-2 ${compact ? 'size-4' : 'size-6'} ${current ? 'ring-2 ring-offset-1 ring-offset-surface' : ''}`}
                style={{
                  borderColor: done || current ? project.color : 'var(--color-line)',
                  background: done ? project.color : 'var(--color-surface)',
                  ['--tw-ring-color' as string]: project.color,
                }}
                aria-hidden
              >
                {done && <Check size={compact ? 10 : 14} className="text-white" strokeWidth={3} />}
              </span>
              <span className="h-0.5 flex-1" style={{ background: done ? project.color : 'var(--color-line)' }} aria-hidden />
            </div>
            {!compact && (
              <span className={`mt-1 w-full truncate px-0.5 text-center text-xs ${current ? 'font-bold text-text' : done ? 'text-text-sub line-through' : 'text-text-sub'}`} title={s.title}>
                {s.title}
              </span>
            )}
            <span className="sr-only">
              {s.title} {done ? '완료' : current ? '진행 중' : '예정'}
            </span>
          </li>
        );
      })}
      <li className="flex shrink-0 flex-col items-center" aria-label="결승선">
        <span className={`flex items-center justify-center ${compact ? 'size-4' : 'size-6'}`} aria-hidden>
          <Flag size={compact ? 14 : 20} className={finished || stats.readyToFinish ? 'text-done' : 'text-text-sub'} fill={finished ? 'currentColor' : 'none'} />
        </span>
        {!compact && <span className="mt-1 text-xs text-text-sub">완주</span>}
      </li>
    </ol>
  );
}

/** 최근 12주 작업 기록(잔디). 칸이 채워질수록 "꾸준히 하고 있다"는 게 보인다. */
export function ActivityGrass({ counts, color, weeks = 12 }: { counts: Map<DateStr, number>; color: string; weeks?: number }) {
  const today = todayStr();
  const start = toDateStr(startOfWeek(toDate(addDaysStr(today, -(weeks - 1) * 7)), { weekStartsOn: 1 }));
  const cols = Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => addDaysStr(start, w * 7 + d)));
  const activeDays = [...counts.keys()].filter((d) => d >= start && d <= today).length;
  return (
    <div className="flex items-end gap-2">
      <div className="flex gap-[3px]" role="img" aria-label={`최근 ${weeks}주 동안 ${activeDays}일 작업함`}>
        {cols.map((col, i) => (
          <div key={i} className="flex flex-col gap-[3px]">
            {col.map((d) => {
              const n = counts.get(d) ?? 0;
              const future = d > today;
              return (
                <span
                  key={d}
                  title={future ? undefined : `${longLabel(d)}: ${n}건`}
                  className={`size-2.5 rounded-[2px] ${d === today ? 'ring-1 ring-text-sub' : ''}`}
                  style={{
                    background: future
                      ? 'transparent'
                      : n === 0
                        ? 'var(--color-line)'
                        : `color-mix(in srgb, ${color} ${Math.min(100, 35 + n * 22)}%, var(--color-surface))`,
                  }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <span className="text-xs text-text-sub">{activeDays}일 작업</span>
    </div>
  );
}

/** 상태 배지: 마무리 구간 / 멈춤 / 마감 */
export function ProjectBadges({ project, stats }: { project: Project; stats: ProjectStats }) {
  const badges: { text: string; cls: string }[] = [];
  if (project.status === 'done') badges.push({ text: '🏁 완주', cls: 'bg-done/15 text-done' });
  else {
    if (stats.readyToFinish) badges.push({ text: '모두 끝! 완주 선언만 남았어요', cls: 'bg-done/15 text-done font-bold' });
    else if (stats.inFinishZone) badges.push({ text: `마무리 구간 · ${stats.total - stats.done}개 남음`, cls: 'bg-accent-soft text-accent font-semibold' });
    if (project.status === 'paused') badges.push({ text: '잠시 멈춤', cls: 'bg-hover text-text-sub' });
    else if (stats.stalled) badges.push({ text: `${stats.daysSinceActivity}일째 손 안 댐`, cls: 'bg-warn/15 text-warn font-semibold' });
    if (stats.daysLeft !== undefined) {
      if (stats.daysLeft < 0) badges.push({ text: `마감 ${-stats.daysLeft}일 지남`, cls: 'bg-holiday-bg text-holiday font-semibold' });
      else if (stats.daysLeft === 0) badges.push({ text: '오늘 마감', cls: 'bg-holiday-bg text-holiday font-semibold' });
      else badges.push({ text: `마감 D-${stats.daysLeft}`, cls: stats.daysLeft <= 7 ? 'bg-holiday-bg text-holiday' : 'bg-hover text-text-sub' });
    }
  }
  if (badges.length === 0) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {badges.map((b) => (
        <span key={b.text} className={`rounded-full px-2 py-0.5 text-xs ${b.cls}`}>
          {b.text}
        </span>
      ))}
    </span>
  );
}

/**
 * 시간 대비 진행 막대: 시작일~목표일 중 지난 시간 비율과 일의 진행률을 나란히 보여 준다.
 * 일이 시간보다 뒤처지면 경고색으로 표시해 "지금 속도로는 마감에 못 끝낸다"를 미리 알려 준다.
 */
export function PaceBar({ project, stats, today }: { project: Project; stats: ProjectStats; today: DateStr }) {
  if (!project.targetDate || project.status === 'done') return null;
  const total = Math.max(1, diffDays(project.targetDate, project.startDate));
  const elapsed = Math.min(1, Math.max(0, diffDays(today, project.startDate) / total));
  const behind = stats.ratio + 0.1 < elapsed;
  const row = (label: string, value: number, color: string) => (
    <div className="flex items-center gap-2 text-xs">
      <span className="w-12 shrink-0 text-text-sub">{label}</span>
      <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-line" aria-hidden>
        <span className="block h-full rounded-full" style={{ width: `${Math.round(value * 100)}%`, background: color }} />
      </span>
      <span className="tabular w-9 text-right">{Math.round(value * 100)}%</span>
    </div>
  );
  return (
    <div className="max-w-md space-y-0.5" role="group" aria-label={`시간 ${Math.round(elapsed * 100)}% 지남, 일 ${Math.round(stats.ratio * 100)}% 완료${behind ? ', 속도가 뒤처짐' : ''}`}>
      {row('지난 시간', elapsed, 'var(--color-text-sub)')}
      {row('한 일', stats.ratio, behind ? 'var(--color-warn)' : project.color)}
      {behind && <p className="text-xs font-medium text-warn">지금 속도로는 목표일을 넘길 수 있어요. 할 일을 더 잘게 나누거나 목표일을 다시 정해 보세요.</p>}
    </div>
  );
}
