import React, { useEffect, useState } from 'react';
import { healthcareOpsService, localDate, PrescriptionFollowup, FollowupStatus } from '@/services/healthcare/healthcareOpsService';
import { getStoredUser } from '@/services/common/apiClient';
import { useRequest } from './useRequest';

const STATUS_STYLES: Record<FollowupStatus, string> = {
  SCHEDULED: 'bg-blue-100 text-blue-800',
  COMPLETED: 'bg-green-100 text-green-800',
  OVERDUE: 'bg-red-100 text-red-800',
};

export function PrescriptionFollowupManager() {
  const [followups, setFollowups] = useState<PrescriptionFollowup[]>([]);
  const { loading, error, run } = useRequest();
  const [date, setDate] = useState(localDate());
  const user = getStoredUser();
  const communityId = user?.communityId ?? 0;

  const load = async () => {
    if (!communityId) return;
    await run(async () => {
      setFollowups(await healthcareOpsService.getPendingFollowups(communityId));
    }, 'Could not load follow-ups. Please try again.');
  };

  useEffect(() => { load(); }, [communityId]);

  const complete = async (id: number) => {
    if (!window.confirm('Mark this follow-up as done?')) return;
    if (await run(() => healthcareOpsService.completeFollowup(id), 'Could not complete this follow-up. Please try again.')) load();
  };

  const due = followups.filter(f => f.followupDate <= date);
  const scheduled = due.filter(f => f.status === 'SCHEDULED');
  const overdue = due.filter(f => f.status === 'OVERDUE');

  return (
    <div className="p-4">
      <div className="flex items-center gap-4 mb-4">
        <label className="text-sm font-medium text-gray-600">Due by:</label>
        <input type="date" value={date} onChange={e => setDate(e.target.value)}
          className="border rounded px-3 py-1.5 text-sm" />
        <span className="text-sm text-blue-600 font-semibold">{scheduled.length} scheduled</span>
        <span className="text-sm text-red-500 font-semibold">{overdue.length} overdue</span>
      </div>

      {error && <p role="alert" className="text-red-600 text-sm mb-3">{error}</p>}

      {loading ? <p className="text-gray-500 text-sm">Loading…</p> : (
        <div className="space-y-2">
          {due.map(f => (
            <div key={f.id} className={`flex items-center gap-4 p-3 rounded-lg border ${f.status === 'OVERDUE' ? 'border-red-200 bg-red-50' : 'bg-white'}`}>
              <div className="flex-1">
                <div className="text-sm font-medium">Patient #{f.patientUserId} · Dr #{f.doctorId}</div>
                <div className="text-xs text-gray-500">{f.medicationName}{f.dosage ? ` · ${f.dosage}` : ''} · Due {f.followupDate}</div>
                {f.followupNotes && <div className="text-xs text-gray-600 mt-1 italic">{f.followupNotes}</div>}
              </div>
              <span className={`px-2 py-1 rounded-full text-xs font-semibold ${STATUS_STYLES[f.status]}`}>
                {f.status}
              </span>
              {f.status !== 'COMPLETED' && (
                <button onClick={() => complete(f.id)} className="px-3 py-1 bg-green-600 text-white rounded text-xs">
                  Mark Done
                </button>
              )}
            </div>
          ))}
          {due.length === 0 && <p className="text-gray-400 text-sm text-center py-6">No follow-ups due by this date</p>}
        </div>
      )}
    </div>
  );
}
