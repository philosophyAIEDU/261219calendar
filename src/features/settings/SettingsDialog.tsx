import type { ReactNode } from 'react';
import { Modal } from '../../components/Modal';
import { usePlanner } from '../../state/PlannerContext';
import { useUi } from '../../state/UiContext';
import type { PlannerSettings } from '../../types';
import { CategoryEditor } from './CategoryEditor';
import { BackupSection } from './BackupSection';
import { ShortcutList } from './ShortcutList';
import { CustomHolidayEditor } from './CustomHolidayEditor';

function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="border-b border-line py-4 first:pt-0 last:border-0">
      <h3 className="mb-2 font-semibold">{title}</h3>
      {children}
    </section>
  );
}

function Radio<T extends string | number>({ name, value, options, onChange }: { name: string; value: T; options: { v: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div role="radiogroup" aria-label={name} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <label key={String(o.v)} className={`flex min-h-11 cursor-pointer items-center rounded-[var(--radius-card)] border px-3 ${value === o.v ? 'border-accent bg-accent-soft font-semibold text-accent' : 'border-line'}`}>
          <input type="radio" name={name} className="sr-only" checked={value === o.v} onChange={() => onChange(o.v)} />
          {o.label}
        </label>
      ))}
    </div>
  );
}

export function SettingsDialog() {
  const { data, dispatch } = usePlanner();
  const { closeDialog } = useUi();
  const s = data.settings;
  const set = (patch: Partial<PlannerSettings>) => dispatch({ type: 'SET_SETTINGS', patch });
  return (
    <Modal title="설정" onClose={closeDialog} size="lg">
      <Group title="보기">
        <div className="space-y-3">
          <div>
            <p className="mb-1 text-sm text-text-sub">한 주의 시작</p>
            <Radio name="한 주의 시작" value={s.weekStartsOn} options={[{ v: 0 as const, label: '일요일' }, { v: 1 as const, label: '월요일' }]} onChange={(v) => set({ weekStartsOn: v })} />
          </div>
          <div>
            <p className="mb-1 text-sm text-text-sub">화면 모드</p>
            <Radio name="화면 모드" value={s.theme} options={[{ v: 'system', label: '시스템 설정' }, { v: 'light', label: '밝게' }, { v: 'dark', label: '눈 보호(어둡게)' }]} onChange={(v) => set({ theme: v })} />
          </div>
          <div>
            <p className="mb-1 text-sm text-text-sub">글자 크기</p>
            <Radio name="글자 크기" value={s.fontSize} options={[{ v: 'small', label: '작게' }, { v: 'normal', label: '보통' }, { v: 'large', label: '크게' }]} onChange={(v) => set({ fontSize: v })} />
          </div>
          <label className="flex min-h-11 items-center gap-2">
            <input type="checkbox" className="size-5" checked={s.showAnniversaries} onChange={(e) => set({ showAnniversaries: e.target.checked })} />
            기념일 표시 (어버이날, 스승의 날, 정월대보름, 단오, 칠석 등)
          </label>
        </div>
      </Group>
      <Group title="카테고리">
        <CategoryEditor />
      </Group>
      <Group title="쉬는 날 직접 추가 (임시공휴일 등)">
        <CustomHolidayEditor />
      </Group>
      <Group title="데이터 백업">
        <BackupSection />
      </Group>
      <Group title="키보드 단축키">
        <ShortcutList />
      </Group>
    </Modal>
  );
}
