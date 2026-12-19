import { useEffect } from 'react';
import type { ThemePref } from '../types';
import { useMediaQuery } from './useMediaQuery';

export type ResolvedTheme = 'light' | 'dark';

export function resolveTheme(pref: ThemePref, systemDark: boolean): ResolvedTheme {
  if (pref === 'system') return systemDark ? 'dark' : 'light';
  return pref;
}

/** 설정값(시스템/밝게/어둡게)을 <html data-theme>에 반영한다. */
export function useApplyTheme(pref: ThemePref, fontSize: string): ResolvedTheme {
  const systemDark = useMediaQuery('(prefers-color-scheme: dark)');
  const theme = resolveTheme(pref, systemDark);
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    document.documentElement.setAttribute('data-font-size', fontSize);
  }, [theme, fontSize]);
  return theme;
}
