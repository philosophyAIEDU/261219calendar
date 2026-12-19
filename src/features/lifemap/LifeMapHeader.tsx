import { Compass } from 'lucide-react';
import type { YearNote } from '../../types';
import { emptyYearNote } from '../../storage/defaults';

interface LifeMapHeaderProps {
  year: number;
  note?: YearNote;
  onChange: (patch: Partial<YearNote>) => void;
}

const lineInput =
  'w-full min-h-11 border-0 border-b border-text-sub/50 bg-transparent px-1 text-base text-text placeholder:text-text-sub/70 focus:border-accent focus:outline-none';

/** 연력 머리 영역: 칸을 누르면 바로 편집되고, 입력하는 즉시 저장된다(밑줄 입력란). */
export function LifeMapHeader({ year, note, onChange }: LifeMapHeaderProps) {
  const n = note ?? emptyYearNote();
  const plan = [...n.actionPlan, '', '', '', '', ''].slice(0, 5);
  return (
    <header className="grid gap-6 rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)] md:grid-cols-[auto_1fr_1fr] print:grid-cols-[auto_1fr_1fr] print:gap-4 print:p-2">
      <div className="flex items-center gap-3">
        <div>
          <div className="tabular text-5xl leading-none font-bold text-lifemap-title print:text-4xl">{year}</div>
          <div className="mt-1 text-3xl leading-none font-extrabold tracking-wide text-text print:text-2xl">LIFE MAP</div>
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
  );
}
