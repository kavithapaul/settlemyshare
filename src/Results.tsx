import { ReactNode, useState } from 'react';
import { Copy } from 'lucide-react';
import { summarize, settle, inr } from './calc';
import type { State } from './state';
const Table = ({ head, rows }: { head: string[]; rows: ReactNode[][] }) => <div className="overflow-x-auto"><table className="w-full text-sm tabular-nums">
  <thead><tr className="border-b">{head.map(h => <th key={h} className="p-2 text-left">{h}</th>)}</tr></thead>
  <tbody>{rows.map((r, i) => <tr key={i} className="border-b">{r.map((c, j) => <td key={j} className="p-2">{c}</td>)}</tr>)}</tbody></table></div>;
const namer = (s: State) => (id: string) => s.people.find(p => p.id === id)!.name;
export function PeopleSummary({ state }: { state: State }) {
  const name = namer(state);
  return <section className="card space-y-3">
    <p>Total spent <b>{inr(state.expenses.reduce((s, e) => s + e.amount, 0))}</b> by a group of <b>{state.people.length}</b></p>
    <Table head={['Person', 'Total paid', 'Fair share', 'Net balance', 'Status']} rows={summarize(state.people, state.expenses).map(s => [
      name(s.participantId), inr(s.totalPaid), inr(s.fairShare), inr(s.netBalance),
      <span className={`rounded-full px-2 py-1 ${s.netBalance > 0 ? 'bg-emerald-100 text-emerald-800' : s.netBalance < 0 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100'}`}>{s.netBalance > 0 ? 'Receives' : s.netBalance < 0 ? 'Pays' : 'Settled'}</span>])} />
  </section>;
}
export function SettlementTable({ state }: { state: State }) {
  const [msg, setMsg] = useState('');
  const name = namer(state);
  const list = settle(summarize(state.people, state.expenses));
  const total = inr(list.reduce((s, t) => s + t.amount, 0));
  const text = ['Settle My Share settlement', ...list.map(t => `${name(t.payerId)} pays ${name(t.payeeId)} ${inr(t.amount)}`), `Total: ${total}`].join('\n');
  if (!list.length) return <section className="card">Everyone is settled. No transfers needed.</section>;
  return <section className="card space-y-3">
    <Table head={['Payer', 'Payee', 'Amount']} rows={list.map(t => [name(t.payerId), name(t.payeeId), inr(t.amount)])} />
    <p>Total to transfer: <b>{total}</b></p>
    <button className="btn primary" onClick={() => navigator.clipboard.writeText(text).then(() => setMsg('Copied. Paste it into WhatsApp.'), () => setMsg('Copy failed. Select the table and copy it manually.'))}><Copy size={16} />Copy settlement</button>
    <p role="status">{msg}</p>
  </section>;
}
