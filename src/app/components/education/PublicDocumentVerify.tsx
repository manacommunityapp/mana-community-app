import { useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { BadgeCheck, ShieldAlert } from 'lucide-react';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

const val = (r: EducationRecord | undefined, key: string) => (r?.[key] !== undefined && r?.[key] !== null && r?.[key] !== '' ? String(r[key]) : '-');

/**
 * Public page at /education/verify/:token. Anyone holding the token printed on a school document can check that it is genuine, still in
 * force and how many signatures it carries. The page shows no more than the API returns: document number, title, holder's first name and
 * last initial, institution and dates.
 */
export function PublicDocumentVerify() {
  const { token = '' } = useParams();
  const q = useQuery({
    queryKey: ['education', 'public-document-verify', token],
    queryFn: () => educationService.verifyDocument(token),
    enabled: token.length > 0,
    retry: false,
  });
  const d = q.data;
  const valid = Boolean(d?.valid);

  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="mx-auto max-w-lg rounded-2xl border bg-white p-6 shadow-sm">
        <h1 className="text-xl font-bold">Document verification</h1>
        <p className="mt-1 text-xs text-slate-500">Checks a school document against the institution's records.</p>

        {q.isLoading && <p className="mt-6 text-sm text-slate-500">Checking...</p>}

        {q.isError && (
          <div role="alert" className="mt-6 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
            <div><strong>No matching document.</strong> The code may have been mistyped, or this document was not issued through the school's system. Do not rely on it until the school confirms it.</div>
          </div>
        )}

        {d && (
          <>
            <div role="status" className={`mt-6 flex items-start gap-3 rounded-xl border p-4 text-sm ${valid ? 'border-emerald-200 bg-emerald-50 text-emerald-900' : 'border-amber-300 bg-amber-50 text-amber-900'}`}>
              {valid ? <BadgeCheck className="mt-0.5 h-5 w-5 shrink-0" /> : <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />}
              <div>
                <strong>{valid ? 'Genuine and in force' : d.status === 'REVOKED' ? 'This document has been revoked' : d.status === 'PENDING_SIGNATURE' ? 'Not yet issued' : 'Genuine but no longer valid'}</strong>
                <div className="text-xs">{valid ? 'It was issued by the institution below and has not been revoked or expired.' : 'Do not accept it as valid proof.'}</div>
              </div>
            </div>
            <dl className="mt-5 grid grid-cols-3 gap-y-2 text-sm">
              <dt className="text-slate-500">Document</dt><dd className="col-span-2 font-semibold">{val(d, 'title')}</dd>
              <dt className="text-slate-500">Number</dt><dd className="col-span-2">{val(d, 'docNumber')}</dd>
              <dt className="text-slate-500">Issued to</dt><dd className="col-span-2">{val(d, 'holder')}</dd>
              <dt className="text-slate-500">Institution</dt><dd className="col-span-2">{val(d, 'institution')}</dd>
              <dt className="text-slate-500">Issued on</dt><dd className="col-span-2">{val(d, 'issuedOn')}</dd>
              <dt className="text-slate-500">Valid until</dt><dd className="col-span-2">{d.expiresOn ? String(d.expiresOn) : 'No expiry'}</dd>
              <dt className="text-slate-500">Signatures</dt><dd className="col-span-2">{val(d, 'signatures')}</dd>
            </dl>
          </>
        )}
      </div>
    </div>
  );
}
