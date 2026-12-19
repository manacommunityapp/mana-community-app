import React, { useState } from 'react';
import { healthcareOpsService, CaregiverConsent } from '@/services/healthcare/healthcareOpsService';

export function CaregiverConsentManager() {
  const [consents, setConsents] = useState<CaregiverConsent[]>([]);
  const [patientId, setPatientId] = useState('');
  const [loading, setLoading] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [error, setError] = useState('');

  const load = async () => {
    if (!patientId) return;
    setLoading(true);
    setError('');
    try {
      setConsents(await healthcareOpsService.getCaregiverConsents(Number(patientId)));
      setLoaded(true);
    } catch {
      setConsents([]);
      setLoaded(false);
      setError('Could not load consents. Please try again.');
    } finally { setLoading(false); }
  };

  const revoke = async (id: number) => {
    if (!window.confirm('Revoke this caregiver\u2019s access?')) return;
    try {
      await healthcareOpsService.revokeConsent(id);
      await load();
    } catch {
      setError('Could not revoke this consent. Please try again.');
    }
  };

  return (
    <div className="p-4">
      <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded px-3 py-2 mb-4">
        Caregiver consent is patient-initiated. Only patients may grant access to caregivers. This view is for support and audit use only.
      </p>

      <div className="flex gap-2 mb-4">
        <input type="number" placeholder="Patient ID" value={patientId} onChange={e => { setPatientId(e.target.value); setConsents([]); setLoaded(false); }}
          className="border rounded px-3 py-2 text-sm w-32" />
        <button onClick={load} className="px-3 py-2 bg-blue-600 text-white rounded text-sm">Load</button>
      </div>

      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}

      {loading ? <p className="text-gray-500 text-sm">Loading…</p> : (
        <div className="space-y-3">
          {consents.map(c => (
            <div key={c.id} className="bg-white border rounded-lg p-4 shadow-sm">
              <div className="flex items-start justify-between">
                <div>
                  <div className="font-semibold text-sm">{c.caregiverName} (#{c.caregiverUserId}) · {c.relationship}</div>
                  <div className="text-xs text-gray-500 mt-1">From {c.validFrom}{c.validUntil ? ` until ${c.validUntil}` : ''}</div>
                  <div className="text-xs text-gray-700 mt-2">Allowed: {c.consentScope}</div>
                </div>
                {!c.revoked && (
                  <button onClick={() => revoke(c.id)} className="px-3 py-1 bg-red-100 text-red-700 rounded text-xs">Revoke</button>
                )}
              </div>
            </div>
          ))}
          {!patientId && <p className="text-gray-400 text-sm text-center py-6">Enter a patient ID to view consents</p>}
          {loaded && consents.length === 0 && <p className="text-gray-400 text-sm text-center py-6">No caregiver consents found</p>}
        </div>
      )}
    </div>
  );
}
