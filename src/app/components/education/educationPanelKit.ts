import { useQueryClient } from '@tanstack/react-query';
import { type EducationRecord } from '../../../services/education/educationService';

/** Shared look-and-feel helpers for the gap-closing education panels (P0 and P1). */
export const input = 'rounded-lg border px-3 py-2 text-xs';
export const button = 'rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50';
export const ghost = 'rounded-lg border px-3 py-1.5 text-xs font-semibold disabled:opacity-50';
export const card = 'rounded-2xl border bg-white p-5 space-y-4';
export const box = 'space-y-2 rounded-xl border p-3';
export const heading = 'text-xs font-bold uppercase text-slate-500';

export const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return '-';
};
export const studentName = (s: EducationRecord) => `${val(s, 'admission_number', 'admissionNumber')} - ${[s.given_name, s.family_name].filter(Boolean).join(' ')}`;
export const errText = (e: unknown) => (e instanceof Error ? e.message : 'Something went wrong. Please try again.');
export const day = (v: unknown) => (v ? String(v).slice(0, 10) : '-');
export const money = (v: unknown) => {
  const n = Number(v);
  return Number.isFinite(n) ? n.toLocaleString('en-IN', { maximumFractionDigits: 2 }) : '-';
};
export const today = () => new Date().toISOString().slice(0, 10);

export function useRefresh() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: ['education'] });
}
