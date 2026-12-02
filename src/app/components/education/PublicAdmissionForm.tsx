import { useState } from 'react';
import { useParams } from 'react-router';
import { useMutation, useQuery } from '@tanstack/react-query';
import { educationService } from '../../../services/education/educationService';

/**
 * Public Admission Enquiry & Application Form (/education/apply/:code).
 * Accessible without login for any VERIFIED Mana Education institution.
 */
export function PublicAdmissionForm() {
  const { code = '' } = useParams();
  const [form, setForm] = useState({
    branchId: '',
    applicantName: '',
    guardianName: '',
    phone: '',
    email: '',
    targetClassName: '',
    notes: '',
  });
  const [submitted, setSubmitted] = useState<{ enquiry_code?: string; institution_name?: string } | null>(null);

  const instQ = useQuery({
    queryKey: ['education', 'public-inst', code],
    queryFn: () => educationService.publicInstitution(code),
    enabled: !!code,
    retry: false,
  });

  const submit = useMutation({
    mutationFn: () =>
      educationService.submitPublicEnquiry(code, {
        ...form,
        ...(form.branchId ? { branchId: Number(form.branchId) } : {}),
        source: 'PUBLIC_PORTAL',
      }),
    onSuccess: (res) => setSubmitted(res),
  });

  const branches = Array.isArray(instQ.data?.branches) ? (instQ.data.branches as Record<string, any>[]) : [];

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-xl rounded-2xl border bg-white p-6 shadow-sm">
        <div className="mb-4">
          <div className="text-xs font-semibold uppercase tracking-wide text-blue-700">Mana Community Admissions</div>
          <h1 className="mt-1 text-2xl font-bold text-slate-900">
            {instQ.data ? String(instQ.data.name) : `Admission Application (${code || 'Institution'})`}
          </h1>
          {instQ.data && (
            <p className="mt-1 text-xs text-slate-500">
              {String(instQ.data.institution_type ?? '')} · Code {String(instQ.data.code ?? code)} · {String(instQ.data.contact_email ?? '')}
            </p>
          )}
        </div>

        {instQ.isError && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">
            Could not find a verified institution for code <strong>{code}</strong>. Please check your admission link.
          </div>
        )}

        {submitted ? (
          <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-5 text-sm text-emerald-900 space-y-2">
            <div className="text-base font-bold">Application Submitted!</div>
            <p>
              Reference Code: <strong className="font-mono">{String(submitted.enquiry_code ?? '')}</strong>
            </p>
            <p>The admissions office of {String(submitted.institution_name ?? instQ.data?.name ?? 'this institution')} will contact you shortly.</p>
          </div>
        ) : (
          instQ.data && (
            <div className="space-y-3">
              {branches.length > 0 && (
                <select
                  value={form.branchId}
                  onChange={(e) => setForm((p) => ({ ...p, branchId: e.target.value }))}
                  className="w-full rounded-xl border px-3 py-2.5 text-sm"
                >
                  <option value="">Select preferred campus / branch</option>
                  {branches.map((b) => (
                    <option key={b.branch_id} value={b.branch_id}>
                      {String(b.name)} {b.city ? `(${b.city})` : ''}
                    </option>
                  ))}
                </select>
              )}
              <input
                placeholder="Student / Applicant full name *"
                value={form.applicantName}
                onChange={(e) => setForm((p) => ({ ...p, applicantName: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
              />
              <input
                placeholder="Parent / Guardian name"
                value={form.guardianName}
                onChange={(e) => setForm((p) => ({ ...p, guardianName: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
              />
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  placeholder="Phone number"
                  value={form.phone}
                  onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                  className="rounded-xl border px-3 py-2.5 text-sm"
                />
                <input
                  type="email"
                  placeholder="Email address"
                  value={form.email}
                  onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                  className="rounded-xl border px-3 py-2.5 text-sm"
                />
              </div>
              <input
                placeholder="Applying for Grade / Course (e.g. Grade 6, B.Tech CSE)"
                value={form.targetClassName}
                onChange={(e) => setForm((p) => ({ ...p, targetClassName: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
              />
              <textarea
                rows={3}
                placeholder="Additional notes (previous school, transport/hostel preference)"
                value={form.notes}
                onChange={(e) => setForm((p) => ({ ...p, notes: e.target.value }))}
                className="w-full rounded-xl border px-3 py-2.5 text-sm"
              />
              {submit.isError && (
                <div className="rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
                  {(submit.error as Error).message}
                </div>
              )}
              <button
                type="button"
                disabled={!form.applicantName || submit.isPending}
                onClick={() => submit.mutate()}
                className="w-full rounded-xl bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
              >
                {submit.isPending ? 'Submitting…' : 'Submit Admission Enquiry'}
              </button>
            </div>
          )
        )}
      </div>
    </div>
  );
}
