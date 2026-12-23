import { useMemo } from 'react';
import type { DateStr, PlannerData } from '../../types';

export interface SearchResult {
  kind: 'event' | 'todo' | 'goal' | 'project' | 'task' | 'log' | 'video' | 'principle';
  title: string;
  detail: string;
  date?: DateStr;
  month?: string;
  eventId?: string;
  projectId?: string;
}

/** 일정(제목·메모·장소), 할 일, 목표, 프로젝트(이름·할 일·기록), 영상(제목·시리즈·메모)·채널 기준을 대상으로 검색 */
export function searchPlanner(data: PlannerData, query: string): SearchResult[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const has = (s?: string) => !!s && s.toLowerCase().includes(q);
  const out: SearchResult[] = [];
  for (const e of data.events) {
    if (has(e.title) || has(e.memo) || has(e.location)) {
      out.push({ kind: 'event', title: e.title, detail: [e.location, e.memo].filter(Boolean).join(' · '), date: e.startDate, eventId: e.id });
    }
  }
  for (const [month, note] of Object.entries(data.monthNotes)) {
    for (const t of note.todos) {
      if (t.carriedTo) continue; // 넘어간 원본 대신 넘어온 할 일을 보여 준다
      if (has(t.text) || has(t.place) || has(t.plan) || has(t.memo) || t.prep?.some((p) => has(p.text))) {
        out.push({ kind: 'todo', title: t.text, detail: [t.done ? '완료' : '할 일', t.place].filter(Boolean).join(' · '), month, date: t.dueDate ?? t.doneAt });
      }
    }
    for (const g of note.goals) if (has(g.text) || has(g.note)) out.push({ kind: 'goal', title: g.text, detail: g.note ?? '목표', month });
  }
  for (const p of data.projects) {
    if (has(p.name) || has(p.why)) out.push({ kind: 'project', title: p.name, detail: p.why ?? '프로젝트', projectId: p.id });
    for (const s of p.stages) for (const t of s.tasks) if (has(t.text)) out.push({ kind: 'task', title: t.text, detail: `${p.name} · ${s.title}`, projectId: p.id, date: t.doneAt ?? t.dueDate });
    for (const l of p.logs) if (has(l.text)) out.push({ kind: 'log', title: l.text, detail: `${p.name} 기록`, projectId: p.id, date: l.date });
  }
  for (const v of data.videos) {
    if (has(v.title) || has(v.series) || has(v.memo)) {
      out.push({ kind: 'video', title: v.title, detail: [v.series, v.status === 'uploaded' ? '업로드함' : '만들 영상'].filter(Boolean).join(' · '), date: v.status === 'uploaded' ? v.uploadedAt : v.targetDate });
    }
  }
  for (const p of data.channel.principles) if (has(p.text)) out.push({ kind: 'principle', title: p.text, detail: '채널 기준' });
  return out.slice(0, 100);
}

export function useSearch(data: PlannerData, query: string): SearchResult[] {
  return useMemo(() => searchPlanner(data, query), [data, query]);
}
