import { useEffect, useState } from 'react';
import type { Participant, Expense } from './calc';
export type Draft = { id?: string; description: string; paidBy: string; amount: string; sharedWith: string[] | null /* null = everyone */; notes: string };
export const blank: Draft = { description: '', paidBy: '', amount: '', sharedWith: null, notes: '' };
export type State = { step: number; people: Participant[]; expenses: Expense[]; draft: Draft };
export type Props = { state: State; update: (p: Partial<State>) => void };
const empty: State = { step: 0, people: [], expenses: [], draft: blank };
const KEY = 'settlemyshare-v1';
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export function useTrip() {
  const [state, set] = useState<State>(() => {
    try {
      const s = JSON.parse(localStorage.getItem(KEY) || 'null');
      return s && Array.isArray(s.people) && Array.isArray(s.expenses) ? { ...empty, ...s } : empty;
    } catch { return empty; }
  });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* storage unavailable */ } }, [state]);
  return { state, update: (p: Partial<State>) => set(s => ({ ...s, ...p })), reset: () => set(empty) };
}
