import { useState } from 'react';
import { Pencil, Trash2, Upload } from 'lucide-react';
import { Props, uid } from './state';
import { downloadTemplate, importSheet } from './import';
export default function ParticipantManager({ state, update }: Props) {
  const [name, setName] = useState(''), [editing, setEditing] = useState(''), [error, setError] = useState('');
  const [importNote, setImportNote] = useState('');
  const onFile = async (file?: File) => {
    if (!file) return;
    setImportNote('');
    try {
      const r = await importSheet(file, state.people);
      update({ people: r.people, expenses: [...state.expenses, ...r.expenses] });
      const added = r.people.length - state.people.length;
      setImportNote(`Imported ${r.expenses.length} expense${r.expenses.length === 1 ? '' : 's'}${added ? `, added ${added} participant${added === 1 ? '' : 's'}` : ''}.${r.errors.length ? ` Skipped: ${r.errors.join(' ')}` : ''}`);
    } catch (e) {
      setImportNote(e instanceof Error ? e.message : 'Could not read that file.');
    }
  };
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
    <div className="rounded-lg border border-dashed border-slate-300 p-3 text-sm">
      <label className="btn inline-flex cursor-pointer items-center gap-2">
        <Upload size={16} /> Import expenses from Excel / CSV
        <input type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={e => { onFile(e.target.files?.[0]); e.target.value = ''; }} />
      </label>
      <p className="mt-2 text-slate-500">Columns: Expense, Paid by, Amount, Shared among (comma-separated names). Blank "Shared among" means everyone.</p>
      <button type="button" className="btn mt-2" onClick={downloadTemplate}>Download Excel template</button>
      {importNote && <p role="status" className="mt-2 text-teal-800">{importNote}</p>}
    </div>
    {!state.people.length && <p className="text-slate-500">Add everyone on the trip, at least two people.</p>}
    <ul className="divide-y">{state.people.map(p => <li key={p.id} className="flex items-center gap-2 py-2">
      <span className="flex-1 break-all">{p.name}</span>
      <button className="btn" aria-label={`Edit ${p.name}`} onClick={() => { setEditing(p.id); setName(p.name); }}><Pencil size={16} /></button>
      <button className="btn" aria-label={`Remove ${p.name}`} onClick={() => remove(p.id)}><Trash2 size={16} /></button>
    </li>)}</ul>
  </section>;
}
