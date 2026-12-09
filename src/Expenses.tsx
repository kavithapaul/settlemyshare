import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { inr, toPaise } from './calc';
import { Props, Draft, blank, uid } from './state';
export default function Expenses({ state, update }: Props) {
  const { draft: d, people, expenses } = state;
  const [error, setError] = useState('');
  const shared = d.sharedWith ?? people.map(p => p.id);
  const edit = (patch: Partial<Draft>) => update({ draft: { ...d, ...patch } });
  const name = (id: string) => people.find(p => p.id === id)?.name ?? '';
  const save = () => {
    const amount = toPaise(d.amount);
    if (!d.description.trim()) return setError('Enter a description.');
    if (!d.paidBy) return setError('Choose who paid.');
    if (amount <= 0 || amount > 1e11) return setError('Enter an amount above 0 (up to 100 crore, 2 decimals, no commas).');
    if (!shared.length) return setError('Select at least one person to share this expense.');
    const item = { id: d.id ?? uid(), description: d.description.trim(), paidBy: d.paidBy, amount, sharedWith: shared, notes: d.notes.trim() };
    update({ expenses: d.id ? expenses.map(e => e.id === d.id ? item : e) : [...expenses, item], draft: blank });
    setError('');
  };
  return <div className="space-y-4">
    <form className="card grid gap-3 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); save(); }}>
      <label className="sm:col-span-2">Description<input className="input" value={d.description} onChange={e => edit({ description: e.target.value })} /></label>
      <label>Paid by<select className="input" value={d.paidBy} onChange={e => edit({ paidBy: e.target.value })}>
        <option value="">Choose a person</option>{people.map(p => <option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
      <label>Amount (₹)<input className="input" inputMode="decimal" value={d.amount} onChange={e => edit({ amount: e.target.value })} /></label>
      <details className="sm:col-span-2"><summary className="input cursor-pointer">Shared with: {shared.length === people.length ? 'Everyone' : `${shared.length} of ${people.length}`}</summary>
        <div className="mt-2 grid grid-cols-2 gap-2">{people.map(p => <label key={p.id} className="flex items-center gap-2">
          <input type="checkbox" checked={shared.includes(p.id)} onChange={e => edit({ sharedWith: e.target.checked ? [...shared, p.id] : shared.filter(x => x !== p.id) })} />{p.name}</label>)}</div>
      </details>
      <label className="sm:col-span-2">Notes (optional)<input className="input" value={d.notes} onChange={e => edit({ notes: e.target.value })} /></label>
      {error && <p role="alert" className="text-red-700 sm:col-span-2">{error}</p>}
      <button className="btn primary">{d.id ? 'Save changes' : 'Add expense'}</button>
      <button type="button" className="btn" onClick={() => { update({ draft: blank }); setError(''); }}>Clear</button>
    </form>
    <section className="card">
      <p className="text-lg font-semibold">Total: {inr(expenses.reduce((s, e) => s + e.amount, 0))}</p>
      {!expenses.length && <p className="text-slate-500">No expenses yet. Add the first one with the form.</p>}
      {!!expenses.length && <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead><tr className="border-b text-left text-slate-500">
            <th className="py-2 pr-3 font-medium">Expense</th>
            <th className="py-2 pr-3 font-medium">Amount</th>
            <th className="py-2 pr-3 font-medium">Paid by</th>
            <th className="py-2 pr-3 font-medium">Shared with</th>
            <th className="py-2 font-medium"><span className="sr-only">Actions</span></th>
          </tr></thead>
          <tbody className="divide-y">{expenses.map(e => <tr key={e.id}>
            <td className="py-2 pr-3 font-medium">
              {e.description}{e.notes && <span className="block text-xs font-normal text-slate-500">{e.notes}</span>}
            </td>
            <td className="py-2 pr-3 whitespace-nowrap">{inr(e.amount)}</td>
            <td className="py-2 pr-3">{name(e.paidBy)}</td>
            <td className="py-2 pr-3">{e.sharedWith.map(name).join(', ')}</td>
            <td className="py-2 whitespace-nowrap">
              <button className="btn" aria-label={`Edit ${e.description}`} onClick={() => update({ draft: { ...e, notes: e.notes ?? '', amount: String(e.amount / 100) } })}><Pencil size={16} /></button>
              <button className="btn" aria-label={`Delete ${e.description}`} onClick={() => { if (confirm('Delete this expense?')) update({ expenses: expenses.filter(x => x.id !== e.id), draft: d.id === e.id ? blank : d }); }}><Trash2 size={16} /></button>
            </td>
          </tr>)}</tbody>
        </table>
      </div>}
    </section>
  </div>;
}
