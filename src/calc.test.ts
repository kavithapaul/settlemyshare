import { describe, it, expect } from 'vitest';
import { summarize, settle, toPaise, Expense } from './calc';
const people = ['a', 'b', 'c', 'd'].map(id => ({ id, name: id }));
const ex = (paidBy: string, amount: number, who: string): Expense => ({ id: who, description: 'x', paidBy, amount, sharedWith: who.split('') });
const nets = (e: Expense[]) => summarize(people, e).map(s => s.netBalance);
const check = (e: Expense[]) => {
  const s = summarize(people, e), t = settle(s), left = new Map(s.map(r => [r.participantId, r.netBalance]));
  t.forEach(x => { expect(x.amount).toBeGreaterThan(0); left.set(x.payerId, left.get(x.payerId)! + x.amount); left.set(x.payeeId, left.get(x.payeeId)! - x.amount); });
  expect([...left.values()].every(v => v === 0)).toBe(true);
  return t;
};
describe('calculations', () => {
  it('splits equally; non-payers owe', () => expect(nets([ex('a', 400, 'abcd')])).toEqual([300, -100, -100, -100]));
  it('handles different groups and non-sharers', () => expect(nets([ex('a', 200, 'ab'), ex('b', 300, 'bcd')])).toEqual([100, 100, -100, -100]));
  it('charges a single sharer, payer excluded', () => expect(nets([ex('a', 500, 'c')])).toEqual([500, 0, -500, 0]));
  it('adds several expenses by one payer', () => expect(summarize(people, [ex('a', 100, 'a'), ex('a', 200, 'b')])[0].totalPaid).toBe(300));
  it('keeps every paisa when rounding', () => { const e = [ex('a', 100, 'abc'), ex('b', 1, 'abcd')]; expect(nets(e).reduce((x, y) => x + y)).toBe(0); check(e); });
  it('makes no transfers when settled', () => expect(check([ex('a', 100, 'a')])).toEqual([]));
  it('uses the fewest transfers', () => expect(check([ex('a', 500, 'c'), ex('b', 300, 'd')])).toHaveLength(2));
  it('parses rupees safely', () => expect([toPaise('0.29'), toPaise('-1'), toPaise('1.005')]).toEqual([29, 0, 0]));
});
