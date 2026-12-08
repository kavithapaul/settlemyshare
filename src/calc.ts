export type Participant = { id: string; name: string };
export type Expense = { id: string; description: string; paidBy: string; amount: number /* paise */; sharedWith: string[]; notes?: string };
export type ParticipantSummary = { participantId: string; totalPaid: number; fairShare: number; netBalance: number };
export type Settlement = { payerId: string; payeeId: string; amount: number };

export const toPaise = (v: string) => /^\d+(\.\d{1,2})?$/.test(v.trim()) ? Math.round(Number(v) * 100) : 0;
export const inr = (p: number) => new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(p / 100);

export function summarize(people: Participant[], expenses: Expense[]): ParticipantSummary[] {
  const rows = new Map(people.map(p => [p.id, { participantId: p.id, totalPaid: 0, fairShare: 0, netBalance: 0 }]));
  let extra = 0; // rotates leftover paise so the same person does not always pay them
  for (const e of expenses) {
    const ids = e.sharedWith.filter(id => rows.has(id));
    const payer = rows.get(e.paidBy);
    if (!payer || !ids.length) continue;
    payer.totalPaid += e.amount;
    const n = ids.length, base = Math.floor(e.amount / n), rem = e.amount % n;
    ids.forEach((id, i) => { rows.get(id)!.fairShare += base + ((i - extra % n + n) % n < rem ? 1 : 0); });
    extra += rem;
  }
  return [...rows.values()].map(r => ({ ...r, netBalance: r.totalPaid - r.fairShare }));
}

type Bal = { id: string; v: number };
function greedy(list: Bal[]): Settlement[] {
  const d = list.filter(b => b.v < 0).map(b => ({ ...b })), c = list.filter(b => b.v > 0).map(b => ({ ...b }));
  const out: Settlement[] = [];
  for (let i = 0, j = 0; i < d.length && j < c.length;) {
    const amount = Math.min(-d[i].v, c[j].v);
    out.push({ payerId: d[i].id, payeeId: c[j].id, amount });
    d[i].v += amount; c[j].v -= amount;
    if (!d[i].v) i++;
    if (!c[j].v) j++;
  }
  return out;
}

/** Fewest transfers (exact up to 15 unsettled people, greedy beyond that). */
export function settle(summary: ParticipantSummary[]): Settlement[] {
  const b = summary.filter(s => s.netBalance).map(s => ({ id: s.participantId, v: s.netBalance }));
  const n = b.length;
  if (n > 15) return greedy([...b].sort((x, y) => Math.abs(y.v) - Math.abs(x.v)));
  // Split into as many zero-sum groups as possible; a group of k needs k-1 transfers.
  const size = 1 << n, sum: number[] = new Array(size).fill(0), best: number[] = new Array(size).fill(0), from: number[] = new Array(size).fill(0);
  for (let m = 1; m < size; m++) {
    sum[m] = sum[m & (m - 1)] + b[31 - Math.clz32(m & -m)].v;
    best[m] = -1;
    for (let i = 0; i < n; i++) if (m & (1 << i)) {
      const prev = m ^ (1 << i);
      if (best[prev] > best[m]) { best[m] = best[prev]; from[m] = prev; }
    }
    if (sum[m] === 0) best[m]++;
  }
  const out: Settlement[] = [];
  let group: Bal[] = [];
  for (let m = size - 1; m; m = from[m]) {
    group.push(b[31 - Math.clz32(m ^ from[m])]);
    if (sum[from[m]] === 0) { out.push(...greedy(group)); group = []; }
  }
  return out;
}
