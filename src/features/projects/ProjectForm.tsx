import { useState } from 'react';
import type { FormEvent } from 'react';
import type { Project } from '../../types';
import { Modal } from '../../components/Modal';
import { Button } from '../../components/Button';
import { newId } from '../../utils/id';
import { todayStr } from '../../utils/date';
import { PROJECT_COLORS, PROJECT_TEMPLATES } from './projectStats';

const inputCls = 'min-h-11 w-full rounded-[var(--radius-cell)] border border-line bg-surface px-3 text-text';
const labelCls = 'mb-1 block text-sm font-medium text-text-sub';

interface ProjectFormProps {
  initial?: Project;
  onSave: (p: Project) => void;
  onClose: () => void;
  /** 이미 진행 중인 프로젝트 수 — 많으면 "하나 끝내고 시작하기"를 권한다 */
  activeCount: number;
  nearlyDone: string[];
}

export function ProjectForm({ initial, onSave, onClose, activeCount, nearlyDone }: ProjectFormProps) {
  const [name, setName] = useState(initial?.name ?? '');
  const [template, setTemplate] = useState('book');
  const [startDate, setStartDate] = useState(initial?.startDate ?? todayStr());
  const [targetDate, setTargetDate] = useState(initial?.targetDate ?? '');
  const [why, setWhy] = useState(initial?.why ?? '');
  const [color, setColor] = useState(initial?.color ?? PROJECT_COLORS[activeCount % PROJECT_COLORS.length]);
  const [error, setError] = useState('');

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return setError('프로젝트 이름을 입력해 주세요.');
    if (targetDate && targetDate < startDate) return setError('목표일이 시작일보다 앞설 수 없어요.');
    const now = new Date().toISOString();
    const stages =
      initial?.stages ??
      (PROJECT_TEMPLATES.find((t) => t.id === template)?.stages ?? []).map((title) => ({ id: newId('stg'), title, done: false, tasks: [] }));
    onSave({
      id: initial?.id ?? newId('prj'),
      name: name.trim(),
      color,
      why: why.trim() || undefined,
      startDate,
      targetDate: targetDate || undefined,
      status: initial?.status ?? 'active',
      stages,
      logs: initial?.logs ?? [],
      doneAt: initial?.doneAt,
      createdAt: initial?.createdAt ?? now,
      updatedAt: now,
    });
  };

  return (
    <Modal
      title={initial ? '프로젝트 설정' : '새 프로젝트 시작'}
      onClose={onClose}
      footer={
        <>
          <Button onClick={onClose}>취소</Button>
          <Button variant="primary" type="submit" form="project-form">
            {initial ? '저장' : '시작하기'}
          </Button>
        </>
      }
    >
      {!initial && (activeCount >= 3 || nearlyDone.length > 0) && (
        <div className="mb-4 rounded-[var(--radius-cell)] border border-warn/40 bg-warn/10 p-3 text-sm">
          {nearlyDone.length > 0 ? (
            <p>
              <strong>거의 다 온 프로젝트가 있어요:</strong> {nearlyDone.join(', ')}. 새로 시작하기 전에 먼저 결승선을 넘어 보는 건 어때요?
            </p>
          ) : (
            <p>
              이미 <strong>{activeCount}개</strong>를 진행 중이에요. 동시에 너무 많이 벌이면 끝맺기가 어려워져요. 하나를 끝내거나 잠시 멈춤으로 바꾸고 시작해 보세요.
            </p>
          )}
        </div>
      )}
      <form id="project-form" onSubmit={submit} className="space-y-4" noValidate>
        <div>
          <label htmlFor="pj-name" className={labelCls}>프로젝트 이름 *</label>
          <input id="pj-name" className={inputCls} value={name} maxLength={50} onChange={(e) => setName(e.target.value)} placeholder="예: 첫 책 『○○○』 쓰기" />
        </div>
        {!initial && (
          <fieldset>
            <legend className={labelCls}>단계 템플릿 (나중에 바꿀 수 있어요)</legend>
            <div className="space-y-1">
              {PROJECT_TEMPLATES.map((t) => (
                <label key={t.id} className={`flex min-h-11 cursor-pointer items-start gap-2 rounded-[var(--radius-cell)] border p-2 ${template === t.id ? 'border-accent bg-accent-soft' : 'border-line'}`}>
                  <input type="radio" name="template" className="mt-1 size-4" checked={template === t.id} onChange={() => setTemplate(t.id)} />
                  <span>
                    <strong>{t.label}</strong>
                    <span className="block text-xs text-text-sub">{t.stages.join(' → ')} → 🏁</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label htmlFor="pj-start" className={labelCls}>시작일</label>
            <input id="pj-start" type="date" className={inputCls} value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <label htmlFor="pj-target" className={labelCls}>목표 완료일 (권장)</label>
            <input id="pj-target" type="date" className={inputCls} value={targetDate} min={startDate} onChange={(e) => setTargetDate(e.target.value)} />
          </div>
        </div>
        <div>
          <label htmlFor="pj-why" className={labelCls}>이걸 끝내면 무엇이 좋을까요? (끝맺음의 이유)</label>
          <textarea id="pj-why" className={`${inputCls} min-h-20 py-2`} value={why} maxLength={200} onChange={(e) => setWhy(e.target.value)} placeholder="예: 내 이름으로 된 책을 부모님께 드리기" />
        </div>
        <fieldset>
          <legend className={labelCls}>색</legend>
          <div className="flex gap-2">
            {PROJECT_COLORS.map((c) => (
              <label key={c} className="cursor-pointer">
                <input type="radio" name="color" className="peer sr-only" checked={color === c} onChange={() => setColor(c)} aria-label={`색 ${c}`} />
                <span className="block size-11 rounded-full border-4 border-surface ring-2 ring-transparent peer-checked:ring-text peer-focus-visible:ring-accent" style={{ background: c }} />
              </label>
            ))}
          </div>
        </fieldset>
        {error && <p role="alert" className="rounded bg-holiday-bg px-3 py-2 text-holiday">{error}</p>}
      </form>
    </Modal>
  );
}
