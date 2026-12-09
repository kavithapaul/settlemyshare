import { useState } from 'react';
import { useTrip } from './state';
import Participants from './Participants';
import Expenses from './Expenses';
import { PeopleSummary, SettlementTable } from './Results';
const steps = ['Participants', 'Expenses', 'People Summary', 'Settlement'];
export default function App() {
  const { state, update, reset } = useTrip();
  const [error, setError] = useState(''), [version, setVersion] = useState(0);
  const { step, people, expenses, draft } = state;
  const go = (to: number) => { setError(''); update({ step: to }); };
  const next = () => {
    if (people.length < 2) return setError('Add at least two participants.');
    if (step === 1 && (draft.id || draft.description || draft.amount || draft.notes)) return setError('You have an unsaved expense. Save it or press Clear.');
    if (step === 1 && !expenses.length) return setError('Add at least one expense.');
    go(step + 1);
  };
  return <main className="mx-auto max-w-3xl space-y-4 p-4">
    <header className="flex items-center justify-between rounded-2xl bg-teal-900 p-4 text-white">
      <div><h1 className="text-2xl font-bold">Trip Settle</h1>
        <p className="text-sm text-teal-100">Split group trip expenses fairly — who owes whom</p></div>
      <button className="underline" onClick={() => { if (confirm('Reset the trip? All names and expenses will be deleted.')) { reset(); setVersion(version + 1); setError(''); } }}>Reset trip</button>
    </header>
    <nav aria-label="Progress"><ol className="grid grid-cols-4 gap-1 text-xs sm:text-sm">{steps.map((s, i) => <li key={s}>
      <button disabled={i > step} onClick={() => go(i)} aria-current={i === step ? 'step' : undefined}
        className={`w-full border-t-4 pt-2 ${i <= step ? 'border-teal-700 font-semibold' : 'border-slate-300 text-slate-500'}`}>{i + 1}. {s}</button></li>)}</ol></nav>
    <h2 className="text-xl font-semibold">{steps[step]}</h2>
    <div key={version}>
      {step === 0 && <Participants state={state} update={update} />}
      {step === 1 && <Expenses state={state} update={update} />}
      {step === 2 && <PeopleSummary state={state} />}
      {step === 3 && <SettlementTable state={state} />}
    </div>
    {error && <p role="alert" className="text-red-700">{error}</p>}
    <footer className="flex justify-between">
      <button className="btn" disabled={step === 0} onClick={() => go(step - 1)}>Back</button>
      {step < 3 ? <button className="btn primary" onClick={next}>Next</button>
        : <button className="btn primary" onClick={() => go(0)}>Finish</button>}
    </footer>
    <p className="text-center text-xs italic text-slate-500">No server or database — data stays in this browser's localStorage. Anyone else opening this link gets a fresh, empty trip.</p>
  </main>;
}
