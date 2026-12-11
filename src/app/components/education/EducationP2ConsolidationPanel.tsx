import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EducationS3UploadField } from './EducationS3UploadField';

interface Props {
  institutionId: number;
  communityId?: number;
  institutionCode?: string;
  mode: 'overview' | 'family' | 'ecosystem';
  branches?: EducationRecord[];
  sections?: EducationRecord[];
  students?: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

/**
 * P2 Ecosystem Consolidation Panel (V631):
 * - overview: Module-Level SaaS Feature Gating matrix & Public Micro-site guest link
 * - family: Digital Diary (classwork/homework/behaviour/circular notes + S3 attachment + Parent Acknowledge)
 * - ecosystem: Horizontal Mana Ticketing tiers & Event Gallery S3 uploads on bridged school events
 */
export function EducationP2ConsolidationPanel({
  institutionId,
  communityId = 0,
  institutionCode = '',
  mode,
  branches = [],
  sections = [],
  students = [],
}: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');

  // Digital Diary
  const [diaryForm, setDiaryForm] = useState({
    branchId: '',
    sectionId: '',
    studentId: '',
    entryType: 'CLASSWORK',
    title: '',
    notes: '',
    mediaId: '',
  });
  const [ackStudentId, setAckStudentId] = useState('');

  // Horizontal Mana Ticketing & Event Gallery
  const [selectedEventId, setSelectedEventId] = useState('');
  const [ticketForm, setTicketForm] = useState({ name: 'Parent Pass', price: '200', capacity: '100', description: '' });
  const [galleryForm, setGalleryForm] = useState({ mediaId: '', url: '', albumName: 'Annual Day', caption: '', featured: true });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = <T = void,>(fn: (arg: T) => Promise<any>, ok: string) =>
    useMutation({
      mutationFn: fn,
      onSuccess: async () => {
        setMsg(ok);
        await invalidate();
      },
      onError: (e: Error) => setMsg(e.message),
    });

  const modulesQ = useQuery({
    queryKey: ['education', institutionId, 'modules'],
    queryFn: () => educationService.institutionModules(institutionId),
    enabled: institutionId > 0 && mode === 'overview',
    retry: false,
  });

  const diaryQ = useQuery({
    queryKey: ['education', institutionId, 'diary'],
    queryFn: () => educationService.diaryEntries(institutionId),
    enabled: institutionId > 0 && mode === 'family',
    retry: false,
  });

  const bridgedEventsQ = useQuery({
    queryKey: ['education', institutionId, 'bridged-events'],
    queryFn: () => educationService.bridgedCommunityEvents(institutionId),
    enabled: institutionId > 0 && mode === 'ecosystem',
    retry: false,
  });

  const activeEventId = Number(selectedEventId || bridgedEventsQ.data?.[0]?.event_id || 0);
  const ticketsQ = useQuery({
    queryKey: ['education', institutionId, 'event-tickets', activeEventId],
    queryFn: () => educationService.eventTicketCategories(institutionId, activeEventId),
    enabled: institutionId > 0 && mode === 'ecosystem' && activeEventId > 0,
    retry: false,
  });
  const galleryQ = useQuery({
    queryKey: ['education', institutionId, 'event-gallery', activeEventId],
    queryFn: () => educationService.eventGallery(institutionId, activeEventId),
    enabled: institutionId > 0 && mode === 'ecosystem' && activeEventId > 0,
    retry: false,
  });

  const toggleModuleOverride = useEducationMutation(
    (mod: { code: string; enabled: boolean }) => {
      const existing = (modulesQ.data?.moduleOverrides ?? {}) as Record<string, boolean>;
      return educationService.updateModuleOverrides(institutionId, { ...existing, [mod.code]: !mod.enabled });
    },
    'SaaS module entitlement updated.',
  );

  const postDiary = useEducationMutation(
    () =>
      educationService.createDiaryEntry(institutionId, {
        branchId: Number(diaryForm.branchId || branches[0]?.id),
        sectionId: Number(diaryForm.sectionId || sections[0]?.id),
        ...(diaryForm.studentId ? { studentId: Number(diaryForm.studentId) } : {}),
        entryType: diaryForm.entryType,
        title: diaryForm.title,
        notes: diaryForm.notes,
        ...(diaryForm.mediaId ? { mediaId: diaryForm.mediaId } : {}),
      }),
    'Digital diary entry published.',
  );

  const ackDiary = useEducationMutation(
    (entryId: number) =>
      educationService.acknowledgeDiaryEntry(institutionId, entryId, {
        studentId: Number(ackStudentId || students[0]?.id),
        note: 'Reviewed by guardian',
      }),
    'Diary entry acknowledged.',
  );

  const addTicket = useEducationMutation(
    () =>
      educationService.addEventTicketCategory(institutionId, activeEventId, {
        name: ticketForm.name,
        price: Number(ticketForm.price || 0),
        capacity: Number(ticketForm.capacity || 100),
        description: ticketForm.description || undefined,
      }),
    'Ticket tier added directly to Mana Ticketing (event_ticket_categories).',
  );

  const addGallery = useEducationMutation(
    () =>
      educationService.addEventGalleryItem(institutionId, activeEventId, {
        ...(galleryForm.mediaId ? { mediaId: galleryForm.mediaId } : {}),
        ...(galleryForm.url ? { url: galleryForm.url } : {}),
        albumName: galleryForm.albumName,
        caption: galleryForm.caption || undefined,
        featured: galleryForm.featured,
      }),
    'Photo added directly to horizontal Mana Event Gallery (event_gallery_item).',
  );

  const enabledSet = new Set<string>((modulesQ.data?.enabledModules as string[]) ?? []);
  const allModules = (modulesQ.data?.allModules as string[]) ?? [];
  const micrositeUrl = institutionCode ? `${window.location.origin}/education/school/${institutionCode}` : '';

  return (
    <div className="mt-6 space-y-4">
      {msg && <div className="rounded-xl border border-indigo-200 bg-indigo-50 px-4 py-2 text-sm text-indigo-900">{msg}</div>}

      {mode === 'overview' && (
        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="font-bold text-slate-900">Module-Level SaaS Feature Gating ({val(modulesQ.data, 'planCode')})</h3>
              <p className="text-xs text-slate-500">Active modules resolved from SaaS tier + per-institution overrides. Click any module pill to toggle override.</p>
            </div>
            {micrositeUrl && (
              <a href={micrositeUrl} target="_blank" rel="noreferrer" className="rounded-xl bg-indigo-700 px-4 py-2 text-xs font-semibold text-white">
                Open Guest Micro-site ({institutionCode})
              </a>
            )}
          </div>
          <div className="flex flex-wrap gap-1.5">
            {allModules.map((mod) => {
              const on = enabledSet.has(mod);
              return (
                <button
                  key={mod}
                  type="button"
                  disabled={toggleModuleOverride.isPending}
                  onClick={() => toggleModuleOverride.mutate({ code: mod, enabled: on })}
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-semibold transition ${
                    on ? 'border-emerald-300 bg-emerald-50 text-emerald-800' : 'border-slate-200 bg-slate-100 text-slate-500'
                  }`}
                >
                  {on ? 'âœ“' : 'ðŸ”’'} {mod}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {mode === 'family' && (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <h3 className="font-bold">Digital Diary (Daily Class / Student Notes)</h3>
            <div className="grid gap-2 sm:grid-cols-2">
              <select value={diaryForm.sectionId} onChange={(e) => setDiaryForm((p) => ({ ...p, sectionId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="">Section ({val(sections[0], 'name')})</option>
                {sections.map((s) => <option key={s.id} value={s.id}>{val(s, 'name')} (#{s.id})</option>)}
              </select>
              <select value={diaryForm.entryType} onChange={(e) => setDiaryForm((p) => ({ ...p, entryType: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs">
                <option value="CLASSWORK">CLASSWORK</option>
                <option value="HOMEWORK_NOTE">HOMEWORK_NOTE</option>
                <option value="BEHAVIOUR">BEHAVIOUR</option>
                <option value="REMARK">REMARK</option>
                <option value="CIRCULAR">CIRCULAR</option>
              </select>
              <select value={diaryForm.studentId} onChange={(e) => setDiaryForm((p) => ({ ...p, studentId: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs sm:col-span-2">
                <option value="">All students in section (broadcast)</option>
                {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name')} {val(s, 'family_name')}</option>)}
              </select>
              <input placeholder="Diary heading" value={diaryForm.title} onChange={(e) => setDiaryForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs sm:col-span-2" />
              <textarea rows={2} placeholder="Daily note / remarks" value={diaryForm.notes} onChange={(e) => setDiaryForm((p) => ({ ...p, notes: e.target.value }))} className="rounded-lg border px-2 py-2 text-xs sm:col-span-2" />
            </div>
            <EducationS3UploadField
              communityId={communityId}
              moduleId={`diary-${institutionId}`}
              label="Attach worksheet / circular (S3)"
              onUploaded={(mediaId) => setDiaryForm((p) => ({ ...p, mediaId }))}
            />
            <button disabled={!diaryForm.title || !diaryForm.notes || postDiary.isPending} onClick={() => postDiary.mutate()} className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-semibold text-white disabled:opacity-50">
              Publish Diary Entry
            </button>
          </div>

          <div className="rounded-2xl border bg-white p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-bold">Recent Diary Feed ({(diaryQ.data ?? []).length})</h3>
              <select value={ackStudentId} onChange={(e) => setAckStudentId(e.target.value)} className="rounded-lg border px-2 py-1 text-xs">
                {students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name')}</option>)}
              </select>
            </div>
            <div className="max-h-60 overflow-auto divide-y text-xs">
              {(diaryQ.data ?? []).map((d) => (
                <div key={d.id} className="py-2 space-y-1">
                  <div className="flex items-center justify-between gap-2">
                    <strong className="text-slate-900">{val(d, 'title')}</strong>
                    <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold">{val(d, 'entry_type')} Â· {val(d, 'diary_date')}</span>
                  </div>
                  <p className="text-slate-600">{val(d, 'notes')}</p>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Section {val(d, 'section_name')} Â· Acks: {val(d, 'ack_count')}</span>
                    <button onClick={() => ackDiary.mutate(Number(d.id))} className="rounded border border-emerald-300 bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-800">
                      {d.acknowledged_by_me ? 'âœ“ Signed' : 'Parent Acknowledge'}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {mode === 'ecosystem' && (
        <div className="rounded-2xl border bg-white p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="font-bold">Mana Ticketing &amp; Event Gallery Bridge (Horizontal Reuse)</h3>
              <p className="text-xs text-slate-500">Manage ticket categories (`event_ticket_categories`) and gallery photos (`event_gallery_item`) directly on bridged Annual Day / Cultural events.</p>
            </div>
            <select value={selectedEventId} onChange={(e) => setSelectedEventId(e.target.value)} className="rounded-lg border px-3 py-2 text-xs">
              {(bridgedEventsQ.data ?? []).map((ev) => (
                <option key={ev.event_id} value={ev.event_id}>#{ev.event_id} {val(ev, 'title')} ({val(ev, 'event_category')})</option>
              ))}
            </select>
          </div>

          {activeEventId > 0 ? (
            <div className="grid gap-4 lg:grid-cols-2">
              <div className="rounded-xl border p-4 space-y-2">
                <h4 className="font-semibold text-sm">Mana Ticketing Tiers ({(ticketsQ.data ?? []).length})</h4>
                <div className="grid gap-2 sm:grid-cols-3">
                  <input placeholder="Tier name" value={ticketForm.name} onChange={(e) => setTicketForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                  <input placeholder="Price (INR)" value={ticketForm.price} onChange={(e) => setTicketForm((p) => ({ ...p, price: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                  <input placeholder="Capacity" value={ticketForm.capacity} onChange={(e) => setTicketForm((p) => ({ ...p, capacity: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                </div>
                <div className="flex gap-2">
                  <button disabled={!ticketForm.name || addTicket.isPending} onClick={() => addTicket.mutate()} className="rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white">Add Ticket Tier</button>
                  <a href={`/event-register/${activeEventId}`} className="rounded-lg border px-3 py-1.5 text-xs font-semibold">Open Mana Ticketing Page</a>
                </div>
                <div className="space-y-1 text-xs">
                  {(ticketsQ.data ?? []).map((tk) => (
                    <div key={tk.id} className="flex justify-between rounded bg-slate-50 px-2.5 py-1">
                      <span>{val(tk, 'name')} ({val(tk, 'ticket_code')})</span>
                      <strong>â‚¹{val(tk, 'price')} Â· Cap {val(tk, 'capacity')}</strong>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border p-4 space-y-2">
                <h4 className="font-semibold text-sm">Mana Event Gallery ({(galleryQ.data ?? []).length})</h4>
                <EducationS3UploadField
                  communityId={communityId}
                  moduleId={`event-gallery-${activeEventId}`}
                  accept="image/*"
                  label="Upload Event Photo to S3"
                  onUploaded={(mediaId, name) => setGalleryForm((p) => ({ ...p, mediaId, caption: p.caption || name }))}
                />
                <div className="grid gap-2 sm:grid-cols-2">
                  <input placeholder="Album name" value={galleryForm.albumName} onChange={(e) => setGalleryForm((p) => ({ ...p, albumName: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                  <input placeholder="Caption" value={galleryForm.caption} onChange={(e) => setGalleryForm((p) => ({ ...p, caption: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
                  <input placeholder="Or external image URL" value={galleryForm.url} onChange={(e) => setGalleryForm((p) => ({ ...p, url: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs sm:col-span-2" />
                </div>
                <button disabled={(!galleryForm.mediaId && !galleryForm.url) || addGallery.isPending} onClick={() => addGallery.mutate()} className="rounded-lg bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white">Add to Event Gallery</button>
                <div className="grid grid-cols-3 gap-2 pt-1">
                  {(galleryQ.data ?? []).slice(0, 6).map((g) => (
                    <div key={g.id} className="rounded border bg-slate-50 p-1 text-[10px]">
                      <div className="font-semibold truncate">{val(g, 'caption', 'album_name')}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ) : (
            <p className="text-xs text-slate-500">Bridge an Annual Day or Cultural event above first to manage tickets and event gallery photos.</p>
          )}
        </div>
      )}
    </div>
  );
}
