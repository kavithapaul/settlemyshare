import { describe, it, expect } from 'vitest';
import { importSheet } from './import';
import { summarize } from './calc';

const csv = (s: string) => new File([s], 't.csv', { type: 'text/csv' });

describe('importSheet', () => {
  it('blank "shared among" means everyone, including people named in later rows', async () => {
    const r = await importSheet(csv([
      'Expense,Paid by,Amount,Shared among',
      'Resort Stay,Kavitha,18000,',
      'Cab,Preetha,3200,Kavitha; Preetha',
      'Dinner,Rose,900,',
    ].join('\n')), []);
    expect(r.people.map(p => p.name)).toEqual(['Kavitha', 'Preetha', 'Rose']);
    const stay = r.expenses.find(e => e.description === 'Resort Stay')!;
    expect(stay.sharedWith).toHaveLength(3);
    const nets = summarize(r.people, r.expenses).map(s => s.netBalance);
    expect(nets).toEqual([1010000, -470000, -540000]);
  });

  it('reports row numbers for bad rows and skips blank rows', async () => {
    const r = await importSheet(csv([
      'Expense,Paid by,Amount,Shared among',
      ',Kavitha,100,',
      'Taxi,,50,',
      'Food,Kavitha,abc,',
      'Hotel,Kavitha,2000,',
    ].join('\n')), []);
    expect(r.expenses).toHaveLength(1);
    expect(r.errors).toHaveLength(3);
    expect(r.errors[0]).toContain('Row 2');
    expect(r.errors[1]).toContain('Row 3');
    expect(r.errors[2]).toContain('Row 4');
  });
});
