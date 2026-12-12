import * as XLSX from 'xlsx';
import type { Expense, Participant } from './calc';
import { uid } from './state';

export type ImportResult = { people: Participant[]; expenses: Expense[]; errors: string[] };

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, '');
const COLUMNS = {
  description: ['expense', 'description', 'item', 'what', 'expensedescription'],
  paidBy: ['paidby', 'payer', 'paid'],
  amount: ['amount', 'cost', 'price', 'rupees'],
  shared: ['sharedamong', 'sharedwith', 'shared', 'splitamong', 'splitbetween', 'split', 'participants'],
};
const findCol = (headers: string[], aliases: string[]) => {
  const h = headers.map(norm);
  for (const a of aliases) { const i = h.indexOf(norm(a)); if (i >= 0) return i; }
  return -1;
};

export function parseAmount(v: unknown): number {
  if (typeof v === 'number' && isFinite(v)) return Math.round(v * 100);
  const s = String(v ?? '').replace(/[₹,\s]/g, '');
  return /^\d+(\.\d{1,2})?$/.test(s) ? Math.round(Number(s) * 100) : 0;
}

export function downloadTemplate() {
  const ws = XLSX.utils.aoa_to_sheet([
    ['Expense', 'Paid by', 'Amount', 'Shared among'],
    ['Hotel stay', 'Asha', 4500, 'Asha, Vikram, Meera'],
    ['Taxi to airport', 'Vikram', 1200, ''],
  ]);
  ws['!cols'] = [{ wch: 24 }, { wch: 14 }, { wch: 10 }, { wch: 32 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, 'Expenses');
  XLSX.writeFile(wb, 'settlemyshare-template.xlsx');
}

/** Reads the first sheet of an .xlsx/.xls/.csv file and maps rows to expenses.
 *  Columns are matched by header name; names in "shared among" are comma-separated.
 *  Unknown people are appended to the participant list. */
export async function importSheet(file: File, people: Participant[]): Promise<ImportResult> {
  const wb = XLSX.read(await file.arrayBuffer());
  const ws = wb.Sheets[wb.SheetNames[0]];
  const rows = XLSX.utils.sheet_to_json<unknown[]>(ws, { header: 1, defval: '', raw: false });
  if (rows.length < 2) throw new Error('The sheet is empty — it needs a header row and at least one expense.');
  const headers = rows[0].map(c => String(c ?? ''));
  const col = {
    description: findCol(headers, COLUMNS.description),
    paidBy: findCol(headers, COLUMNS.paidBy),
    amount: findCol(headers, COLUMNS.amount),
    shared: findCol(headers, COLUMNS.shared),
  };
  if (col.description < 0 || col.paidBy < 0 || col.amount < 0)
    throw new Error(`Could not find the Expense, Paid by and Amount columns. Found: ${headers.join(', ')}`);

  const all = [...people];
  const key = (n: string) => n.trim().toLowerCase().replace(/\s+/g, ' ');
  const idByName = new Map(all.map(p => [key(p.name), p.id]));
  const personId = (raw: string) => {
    const name = raw.trim().replace(/\s+/g, ' ');
    if (!name) return null;
    const k = key(name);
    if (!idByName.has(k)) {
      const p = { id: uid(), name };
      all.push(p); idByName.set(k, p.id);
    }
    return idByName.get(k)!;
  };

  const dataRows = rows.slice(1);
  // First pass: register every name so a blank "shared among" means the whole group,
  // not just the people seen in earlier rows.
  dataRows.forEach(r => {
    const payerName = String(r[col.paidBy] ?? '').trim();
    if (payerName) personId(payerName);
    if (col.shared >= 0) String(r[col.shared] ?? '').split(/[,;]/).forEach(s => {
      const n = s.trim().replace(/\s+/g, ' ');
      if (n) personId(n);
    });
  });

  const expenses: Expense[] = [], errors: string[] = [];
  dataRows.forEach((r, i) => {
    const rowNo = i + 2;
    const description = String(r[col.description] ?? '').trim();
    const payerName = String(r[col.paidBy] ?? '').trim();
    const amount = parseAmount(r[col.amount]);
    const sharedRaw = col.shared >= 0 ? String(r[col.shared] ?? '') : '';
    if (!description && !payerName && !amount && !sharedRaw.trim()) return; // skip blank rows
    const payer = payerName ? personId(payerName) : null;
    if (!description) return errors.push(`Row ${rowNo}: missing expense name.`);
    if (!payer) return errors.push(`Row ${rowNo}: missing "paid by" name.`);
    if (amount <= 0) return errors.push(`Row ${rowNo}: invalid amount "${String(r[col.amount] ?? '')}".`);
    const names = sharedRaw.split(/[,;]/).map(s => s.trim()).filter(Boolean);
    const sharedWith = names.length ? [...new Set(names.map(personId).filter((x): x is string => !!x))] : all.map(p => p.id);
    if (!sharedWith.length) return errors.push(`Row ${rowNo}: nobody to share with.`);
    expenses.push({ id: uid(), description, paidBy: payer, amount, sharedWith });
  });
  if (!expenses.length && !errors.length) throw new Error('No expense rows found in the sheet.');
  return { people: all, expenses, errors };
}
