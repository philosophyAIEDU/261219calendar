import type { ReactNode } from 'react';
import { ChevronDown, Compass } from 'lucide-react';
import type { YearNote } from '../../types';
import { emptyYearNote } from '../../storage/defaults';

interface LifeMapHeaderProps {
  year: number;
  note?: YearNote;
  onChange: (patch: Partial<YearNote>) => void;
  /** 접혀 있으면 한 줄 요약만 보여 주고 표에 자리를 내준다. 인쇄할 때는 항상 펼친다. */
  open?: boolean;
  onToggle?: () => void;
  /** 머리 줄 오른쪽에 붙일 조작(칸 보기 전환 등) */
  extra?: ReactNode;
}

const lineInput =
  'w-full min-h-11 border-0 border-b border-text-sub/50 bg-transparent px-1 text-base text-text placeholder:text-text-sub/70 focus:border-accent focus:outline-none';

/** 연력 머리 영역: 칸을 누르면 바로 편집되고, 입력하는 즉시 저장된다(밑줄 입력란). */
export function LifeMapHeader({ year, note, onChange, open = true, onToggle, extra }: LifeMapHeaderProps) {
  const n = note ?? emptyYearNote();
  const plan = [...n.actionPlan, '', '', '', '', ''].slice(0, 5);
  const planCount = plan.filter((l) => l.trim()).length;
  return (
    <div className="rounded-[var(--radius-card)] border border-line bg-surface shadow-[var(--shadow-card)]">
      <div className={`flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-2 ${open ? 'border-b border-line' : ''} print:hidden`}>
        <div className="flex items-baseline gap-2">
          <span className="tabular text-2xl leading-none font-bold text-lifemap-title">{year}</span>
          <span className="text-xl leading-none font-extrabold tracking-wide">LIFE MAP</span>
        </div>
        {!open && (
          <dl className="flex min-w-0 flex-1 flex-wrap items-center gap-x-5 gap-y-1 text-sm">
            <div className="flex min-w-0 gap-1.5">
              <dt className="font-bold">My one Word</dt>
              <dd className={`truncate ${n.oneWord ? 'font-semibold' : 'text-text-sub'}`}>{n.oneWord || '—'}</dd>
            </div>
            <div className="flex min-w-0 gap-1.5">
              <dt className="font-bold">My Goal</dt>
              <dd className={`max-w-[28rem] truncate ${n.goal ? '' : 'text-text-sub'}`}>{n.goal || '—'}</dd>
            </div>
            <div className="flex gap-1.5">
              <dt className="font-bold">Action Plan</dt>
              <dd className="text-text-sub">{planCount}/5줄</dd>
            </div>
          </dl>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
        {extra}
        {onToggle && (
          <button
            type="button"
            aria-expanded={open}
            onClick={onToggle}
            className="flex min-h-11 items-center gap-1 rounded-[var(--radius-cell)] px-3 text-sm font-medium text-accent hover:bg-hover"
          >
            <ChevronDown size={16} className={open ? 'rotate-180' : ''} aria-hidden />
            {open ? '접기' : '올해 목표 펼쳐서 쓰기'}
          </button>
        )}
        </div>
      </div>
    <header className={`${open ? 'grid' : 'hidden print:grid'} gap-5 p-4 md:grid-cols-[auto_1fr_1fr] print:grid-cols-[auto_1fr_1fr] print:gap-4 print:p-2`}>
      <div className="flex items-center gap-3">
        <div>
          <div className="tabular text-4xl leading-none font-bold text-lifemap-title">{year}</div>
          <div className="mt-1 text-2xl leading-none font-extrabold tracking-wide text-text">LIFE MAP</div>
        </div>
        <Compass size={44} strokeWidth={1.5} className="text-text-sub" aria-hidden />
      </div>
      <div className="space-y-3">
        <div>
          <label htmlFor="lm-word" className="text-sm font-bold text-text">
            My one Word <span className="text-xs font-normal text-text-sub">올해의 한 단어</span>
          </label>
          <input
            id="lm-word"
            className={`${lineInput} text-lg font-semibold`}
            value={n.oneWord}
            maxLength={20}
            placeholder="예: 꾸준함"
            onChange={(e) => onChange({ oneWord: e.target.value })}
          />
        </div>
        <div>
          <label htmlFor="lm-goal" className="text-sm font-bold text-text">
            My Goal <span className="text-xs font-normal text-text-sub">올해의 목표</span>
          </label>
          <input
            id="lm-goal"
            className={lineInput}
            value={n.goal}
            maxLength={80}
            placeholder="예: 건강한 몸과 마음 만들기"
            onChange={(e) => onChange({ goal: e.target.value })}
          />
        </div>
      </div>
      <fieldset>
        <legend className="text-sm font-bold text-text">
          Action Plan <span className="text-xs font-normal text-text-sub">실천 계획</span>
        </legend>
        <ol className="space-y-0">
          {plan.map((line, i) => (
            <li key={i} className="flex items-center gap-1">
              <span className="tabular w-5 text-sm text-text-sub">{i + 1}.</span>
              <input
                aria-label={`실천 계획 ${i + 1}`}
                className={`${lineInput} min-h-9`}
                value={line}
                maxLength={60}
                onChange={(e) => {
                  const next = [...plan];
                  next[i] = e.target.value;
                  onChange({ actionPlan: next });
                }}
              />
            </li>
          ))}
        </ol>
      </fieldset>
    </header>
    </div>
  );
}
