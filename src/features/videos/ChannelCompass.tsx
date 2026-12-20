import { useState } from 'react';
import type { FormEvent } from 'react';
import { ArrowDown, ArrowUp, Compass, Plus, Trash2 } from 'lucide-react';
import type { Video } from '../../types';
import { usePlanner } from '../../state/PlannerContext';
import { Button, IconButton } from '../../components/Button';
import { newId } from '../../utils/id';
import { EXAMPLE_PRINCIPLES } from './videoStats';

const fieldCls = 'w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-text';

/**
 * 채널 방향(나침반). 미션·대상·꼭 지킬 기준을 늘 화면 맨 위에 두고,
 * 올해 올린 영상이 각 기준을 얼마나 지켰는지 함께 보여 줘서 방향을 놓치지 않게 한다.
 */
export function ChannelCompass({ uploadedThisYear, year }: { uploadedThisYear: Video[]; year: number }) {
  const { data, dispatch } = usePlanner();
  const { mission, audience, principles } = data.channel;
  const [draft, setDraft] = useState('');

  const add = (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text) return;
    dispatch({ type: 'ADD_PRINCIPLE', principle: { id: newId('prn'), text } });
    setDraft('');
  };

  const addExamples = () => {
    for (const text of EXAMPLE_PRINCIPLES) dispatch({ type: 'ADD_PRINCIPLE', principle: { id: newId('prn'), text } });
  };

  const total = uploadedThisYear.length;

  return (
    <section aria-labelledby="compass-title" className="rounded-[var(--radius-card)] border-2 border-accent/40 bg-surface p-4 shadow-[var(--shadow-card)]">
      <h3 id="compass-title" className="mb-3 flex items-center gap-2 text-lg font-bold text-accent">
        <Compass size={22} aria-hidden /> 채널 방향 — 늘 여기서 시작해요
      </h3>
      <div className="grid gap-3 md:grid-cols-[2fr_1fr]">
        <div>
          <label htmlFor="ch-mission" className="mb-1 block text-sm font-medium text-text-sub">이 채널이 존재하는 이유 (미션)</label>
          <textarea
            id="ch-mission"
            rows={2}
            className={`${fieldCls} memo-paper py-2 text-base font-semibold`}
            value={mission}
            onChange={(e) => dispatch({ type: 'SET_CHANNEL', patch: { mission: e.target.value } })}
            placeholder="예: 교수님·교육자가 AI를 두려움 없이 수업에 들여와, 학생의 생각하는 힘을 키우도록 돕는다."
            maxLength={300}
          />
        </div>
        <div>
          <label htmlFor="ch-audience" className="mb-1 block text-sm font-medium text-text-sub">누구를 위한 영상인가</label>
          <textarea
            id="ch-audience"
            rows={2}
            className={`${fieldCls} py-2`}
            value={audience}
            onChange={(e) => dispatch({ type: 'SET_CHANNEL', patch: { audience: e.target.value } })}
            placeholder="예: 대학 교수님, 초·중·고 선생님, 교육 연구자"
            maxLength={200}
          />
        </div>
      </div>

      <div className="mt-4">
        <div className="mb-1 flex flex-wrap items-baseline justify-between gap-2">
          <h4 className="text-sm font-semibold">꼭 지킬 기준 — 영상마다 체크해요</h4>
          {total > 0 && <span className="text-xs text-text-sub">{year}년에 올린 영상 {total}편 기준 지킨 비율</span>}
        </div>
        {principles.length === 0 && (
          <div className="mb-2 rounded-[var(--radius-cell)] border border-dashed border-line p-3 text-sm text-text-sub">
            <p>영상을 만들 때마다 확인할 기준을 적어 두세요. 기획할 때, 올리기 전에 이 목록으로 점검해요.</p>
            <Button variant="ghost" onClick={addExamples} className="mt-1 text-accent">
              예시 기준 넣기
            </Button>
          </div>
        )}
        <ol className="space-y-1">
          {principles.map((p, i) => {
            const kept = uploadedThisYear.filter((v) => v.checks.includes(p.id)).length;
            const pct = total ? Math.round((kept / total) * 100) : 0;
            return (
              <li key={p.id} className="flex items-center gap-1">
                <span className="tabular w-6 shrink-0 text-center font-bold text-accent" aria-hidden>
                  {i + 1}
                </span>
                <input
                  aria-label={`기준 ${i + 1}`}
                  className={`${fieldCls} min-h-11 min-w-0 flex-1`}
                  value={p.text}
                  onChange={(e) => dispatch({ type: 'UPDATE_PRINCIPLE', id: p.id, text: e.target.value })}
                  maxLength={200}
                />
                {total > 0 && (
                  <span
                    className={`tabular hidden w-24 shrink-0 text-right text-xs sm:block ${pct < 50 ? 'font-semibold text-warn' : 'text-text-sub'}`}
                    title={`올린 영상 ${total}편 중 ${kept}편이 이 기준을 지켰어요`}
                  >
                    {kept}/{total}편 · {pct}%
                  </span>
                )}
                <span className="hidden sm:contents">
                <IconButton label="위로" disabled={i === 0} onClick={() => dispatch({ type: 'MOVE_PRINCIPLE', id: p.id, direction: -1 })} className="disabled:opacity-30">
                  <ArrowUp size={16} aria-hidden />
                </IconButton>
                <IconButton
                  label="아래로"
                  disabled={i === principles.length - 1}
                  onClick={() => dispatch({ type: 'MOVE_PRINCIPLE', id: p.id, direction: 1 })}
                  className="disabled:opacity-30"
                >
                  <ArrowDown size={16} aria-hidden />
                </IconButton>
                </span>
                <IconButton label="기준 삭제" onClick={() => dispatch({ type: 'DELETE_PRINCIPLE', id: p.id })}>
                  <Trash2 size={16} aria-hidden />
                </IconButton>
              </li>
            );
          })}
        </ol>
        <form onSubmit={add} className="mt-2 flex gap-2">
          <input
            aria-label="새 기준"
            className={`${fieldCls} min-h-11 flex-1`}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="새 기준 (예: 10분 안에 핵심 하나만 전달하는가?)"
            maxLength={200}
          />
          <Button type="submit">
            <Plus size={16} aria-hidden /> 추가
          </Button>
        </form>
      </div>
    </section>
  );
}
