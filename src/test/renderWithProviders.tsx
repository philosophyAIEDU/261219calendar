import type { ReactElement } from 'react';
import { render } from '@testing-library/react';
import { PlannerProvider } from '../state/PlannerContext';
import { UiProvider } from '../state/UiContext';
import { createEmptyData } from '../storage/defaults';
import type { PlannerData } from '../types';

export function makeData(patch: Partial<PlannerData> = {}): PlannerData {
  const base = createEmptyData();
  return { ...base, ...patch, settings: { ...base.settings, ...(patch.settings ?? {}) } };
}

export function renderWithProviders(ui: ReactElement, data: PlannerData = makeData()) {
  return render(
    <PlannerProvider initial={{ status: 'ok', data }}>
      <UiProvider>{ui}</UiProvider>
    </PlannerProvider>,
  );
}
