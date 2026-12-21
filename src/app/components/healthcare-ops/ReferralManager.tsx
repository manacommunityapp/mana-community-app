import React, { useState } from 'react';
import { healthcareOpsService, localDate, DoctorReferral, ReferralStatus } from '@/services/healthcare/healthcareOpsService';
import { useRequest } from './useRequest';

const STATUS_STYLES: Record<ReferralStatus, string> = {
  ISSUED: 'bg-blue-100 text-blue-800',
  BOOKED: 'bg-purple-100 text-purple-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CLOSED: 'bg-gray-200 text-gray-600',
};

const STEPS: ReferralStatus[] = ['ISSUED', 'BOOKED', 'COMPLETED'];

function StepIndicator({ status }: { status: ReferralStatus }) {
  if (status === 'CLOSED') return <span className={`px-2 py-0.5 rounded-full text-xs font-semibold ${STATUS_STYLES.CLOSED}`}>CLOSED</span>;
  const idx = STEPS.indexOf(status);
  return (
    <div className="flex items-center gap-1 text-xs">
      {STEPS.map((s, i) => (
        <React.Fragment key={s}>
          <span className={`px-2 py-0.5 rounded-full font-semibold ${i <= idx ? STATUS_STYLES[s] : 'bg-gray-100 text-gray-400'}`}>{s}</span>
          {i < STEPS.length - 1 && <span className="text-gray-300">→</span>}
        </React.Fragment>
      ))}
    </div>
  );
}

export function ReferralManager() {
  const [referrals, setReferrals] = useState<DoctorReferral[]>([]);
  const [patientId, setPatientId] = useState('');
  const { loading, error, run } = useRequest();
  const [loaded, setLoaded] = useState(false);
  const [bookId, setBookId] = useState<number | null>(null);
  const [bookDate, setBookDate] = useState('');

  const load = async () => {
    if (!patientId) return;
    await run(async () => {
      setReferrals(await healthcareOpsService.getReferralsForPatient(Number(patientId)));
      setLoaded(true);
    }, 'Could not load referrals. Please try again.');
  };

  const book = async () => {
    if (!bookId) return;
    const saved = await run(() => healthcareOpsService.bookReferral(bookId, bookDate), 'Could not book this referral. Please try again.');
    setBookId(null);
    if (saved) load();
  };

  const complete = async (id: number) => {
    if (await run(() => healthcareOpsService.completeReferral(id), 'Could not complete this referral. Please try again.')) load();
  };

  return (
    <div className="p-4">
      <div className="flex gap-2 mb-4">
        <input type="number" placeholder="Patient ID" value={patientId} onChange={e => { setPatientId(e.target.value); setReferrals([]); setLoaded(false); }}
          className="border rounded px-3 py-2 text-sm w-32" />
        <button onClick={load} className="px-3 py-2 bg-blue-600 text-white rounded text-sm">Load Referrals</button>
      </div>

      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}

      {loading ? <p className="text-gray-500 text-sm">Loading…</p> : (
        <div className="space-y-3">
          {referrals.map(r => (
            <div key={r.id} className="bg-white border rounded-lg p-4 shadow-sm">
              <div className="flex items-start justify-between mb-3">
                <div>
                  <div className="font-semibold text-sm">Dr #{r.referringDoctorId} → {r.referredToName} · {r.specialty}</div>
                  <div className="text-xs text-gray-500 mt-0.5">{r.reason}</div>
                  <div className="text-xs text-gray-400 mt-0.5">
                    {r.referredAt && `Issued ${r.referredAt}`}{r.appointmentDate && ` · Appointment ${r.appointmentDate}`}
                  </div>
                </div>
                <div className="flex flex-col gap-2 items-end">
                  {r.status === 'ISSUED' && (
                    <button onClick={() => { setBookId(r.id); setBookDate(localDate()); }} className="px-3 py-1 bg-purple-600 text-white rounded text-xs">Book appointment</button>
                  )}
                  {r.status === 'BOOKED' && (
                    <button onClick={() => complete(r.id)} className="px-3 py-1 bg-green-600 text-white rounded text-xs">Complete</button>
                  )}
                </div>
              </div>
              <StepIndicator status={r.status} />
            </div>
          ))}
          {!patientId && <p className="text-gray-400 text-sm text-center py-6">Enter a patient ID to view referrals</p>}
          {loaded && referrals.length === 0 && <p className="text-gray-400 text-sm text-center py-6">No referrals found</p>}
        </div>
      )}

      {bookId !== null && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-xl p-6 w-80 shadow-xl">
            <h3 className="font-bold mb-3">Book appointment</h3>
            <label className="text-xs text-gray-500 block mb-1" htmlFor="referral-date">Appointment date</label>
            <input id="referral-date" type="date" value={bookDate} onChange={e => setBookDate(e.target.value)}
              className="w-full border rounded px-3 py-2 text-sm mb-4" />
            <div className="flex gap-2 justify-end">
              <button onClick={() => setBookId(null)} className="px-4 py-2 bg-gray-100 rounded text-sm">Cancel</button>
              <button onClick={book} disabled={!bookDate} className="px-4 py-2 bg-purple-600 text-white rounded text-sm disabled:opacity-50">Save</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
