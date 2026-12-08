import { useState } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { Props, uid } from './state';
export default function ParticipantManager({ state, update }: Props) {
  const [name, setName] = useState(''), [editing, setEditing] = useState(''), [error, setError] = useState('');
  const save = () => {
    const n = name.trim().replace(/\s+/g, ' ');
    if (!n) return setError('Enter a name.');
    if (state.people.some(p => p.id !== editing && p.name.toLowerCase() === n.toLowerCase())) return setError(`${n} is already on the list.`);
    update({ people: editing ? state.people.map(p => p.id === editing ? { ...p, name: n } : p) : [...state.people, { id: uid(), name: n }] });
    setName(''); setEditing(''); setError('');
  };
  const remove = (id: string) => {
    if (state.expenses.some(e => e.paidBy === id || e.sharedWith.includes(id))) return setError('This person is part of an expense. Edit or delete that expense first.');
    if (!confirm('Remove this participant?')) return;
    update({ people: state.people.filter(p => p.id !== id), draft: { ...state.draft, paidBy: '', sharedWith: null } });
    if (editing === id) { setEditing(''); setName(''); }
  };
  return <section className="card space-y-3">
    <form className="flex gap-2" onSubmit={e => { e.preventDefault(); save(); }}>
      <input className="input" aria-label="Participant name" placeholder="Participant name" value={name} onChange={e => setName(e.target.value)} />
      <button className="btn primary">{editing ? 'Save' : 'Add'}</button>
    </form>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    {!state.people.length && <p className="text-slate-500">Add everyone on the trip, at least two people.</p>}
    <ul className="divide-y">{state.people.map(p => <li key={p.id} className="flex items-center gap-2 py-2">
      <span className="flex-1 break-all">{p.name}</span>
      <button className="btn" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p.id); setName(p.name); }}><Pencil size={16} /></button>
      <button className="btn" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}><Trash2 size={16} /></button>
    </li>)}</ul>
  </section>;
}
