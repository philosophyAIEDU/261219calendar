import { useEffect, useRef } from 'react';

export type ShortcutMap = Record<string, (e: KeyboardEvent) => void>;

export const SHORTCUT_LIST: { keys: string; desc: string }[] = [
  { keys: '← / →', desc: '이전 / 다음 (월간: 한 달, 연간: 한 해)' },
  { keys: 'T', desc: '오늘로 이동' },
  { keys: 'M', desc: '월간 보기' },
  { keys: 'Y', desc: '연간 보기 (LIFE MAP)' },
  { keys: 'P', desc: '프로젝트 보기' },
  { keys: 'V', desc: '영상 보기' },
  { keys: 'N', desc: '새 일정' },
  { keys: '/', desc: '검색' },
  { keys: 'Esc', desc: '창 닫기' },
];

function isTyping(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName;
  return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || target.isContentEditable;
}

/** 입력창에 포커스가 있거나 모달이 열려 있으면 단축키를 무시한다. 키는 e.key 소문자 기준. */
export function useKeyboardShortcuts(map: ShortcutMap, enabled = true): void {
  const ref = useRef(map);
  ref.current = map;
  useEffect(() => {
    if (!enabled) return;
    const handler = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
      if (isTyping(e.target)) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      const fn = ref.current[key];
      if (fn) {
        e.preventDefault();
        fn(e);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [enabled]);
}
