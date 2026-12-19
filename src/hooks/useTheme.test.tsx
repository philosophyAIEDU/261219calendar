/// <reference types="node" />
import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from '../App';
import { createEmptyData, STORAGE_KEY } from '../storage/defaults';
import { resolveTheme } from './useTheme';

describe('테마', () => {
  it('시스템 설정 해석', () => {
    expect(resolveTheme('system', true)).toBe('dark');
    expect(resolveTheme('system', false)).toBe('light');
    expect(resolveTheme('light', true)).toBe('light');
  });

  it('해/달 버튼으로 전환하면 <html data-theme>가 바뀌고 선택이 저장된다', async () => {
    const d = createEmptyData();
    d.settings.theme = 'light';
    localStorage.setItem(STORAGE_KEY, JSON.stringify(d));
    render(<App />);
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
    await userEvent.click(screen.getByRole('button', { name: /눈 보호/ }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('dark');
    await new Promise((r) => setTimeout(r, 400));
    expect(JSON.parse(localStorage.getItem(STORAGE_KEY)!).settings.theme).toBe('dark');
    await userEvent.click(screen.getByRole('button', { name: '밝은 화면으로' }));
    expect(document.documentElement.getAttribute('data-theme')).toBe('light');
  });

  it('인쇄용 CSS는 다크 모드에서도 밝은 토큰을 쓴다', () => {
    // 인쇄 규칙은 CSS 파일 자체를 검사한다(테스트 환경에서는 CSS를 적용하지 않음).
    const css = readFileSync(`${process.cwd()}/src/index.css`, 'utf8');
    const print = css.slice(css.indexOf('@media print'));
    expect(print).toMatch(/\[data-theme='dark'\]/);
    expect(print).toContain('--color-bg: #faf8f5');
    expect(print).toContain('--color-text: #2b2b2b');
    expect(print).toContain('--color-holiday: #c62f2f');
    expect(print).toContain('print-color-adjust: exact');
    expect(print).toContain('size: A4 landscape');
  });
});
