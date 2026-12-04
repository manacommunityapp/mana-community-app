import { Link, useParams } from 'react-router';
import { useQuery } from '@tanstack/react-query';
import { CalendarDays, GraduationCap, Image as ImageIcon, MapPin, Ticket, Trophy } from 'lucide-react';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { EDUCATION_LOCALES, useEducationI18n, type EducationLocale } from '../../../services/education/educationI18n';

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return '—';
};

/**
 * Public Institution Micro-site (Guest View) at /education/school/:code.
 * Unauthenticated showcase reusing horizontal Mana Events, Ticketing, Gallery & Sports.
 */
export function PublicInstitutionMicrosite() {
  const { code = '' } = useParams();
  const { locale, setLocale, t } = useEducationI18n();

  const micrositeQ = useQuery({
    queryKey: ['education', 'public-microsite', code],
    queryFn: () => educationService.publicInstitutionMicrosite(code),
    enabled: !!code,
    retry: false,
  });

  const inst = (micrositeQ.data?.institution ?? {}) as EducationRecord;
  const stats = (micrositeQ.data?.stats ?? {}) as EducationRecord;
  const courses = (micrositeQ.data?.courses ?? []) as EducationRecord[];
  const events = (micrositeQ.data?.events ?? []) as EducationRecord[];
  const gallery = (micrositeQ.data?.gallery ?? []) as EducationRecord[];
  const sports = (micrositeQ.data?.sports ?? []) as EducationRecord[];
  const branches = (Array.isArray(inst.branches) ? inst.branches : []) as EducationRecord[];

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="bg-gradient-to-r from-blue-900 via-indigo-900 to-slate-900 text-white">
        <div className="mx-auto max-w-6xl px-4 py-10">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold">
                <GraduationCap size={14} /> Verified Mana Education Campus · {val(inst, 'institution_type')}
              </div>
              <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{val(inst, 'name') !== '—' ? val(inst, 'name') : code}</h1>
              <p className="mt-1 text-sm text-blue-100">
                Code: {val(inst, 'code')} · {val(inst, 'contact_email')} · {val(inst, 'contact_phone')}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <select
                value={locale}
                onChange={(e) => setLocale(e.target.value as EducationLocale)}
                className="rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold text-white"
              >
                {EDUCATION_LOCALES.map((l) => (
                  <option key={l.code} value={l.code} className="text-slate-900">
                    {l.label}
                  </option>
                ))}
              </select>
              <Link
                to={`/education/apply/${encodeURIComponent(code)}`}
                className="rounded-xl bg-emerald-500 px-5 py-2.5 text-sm font-bold text-white shadow hover:bg-emerald-400"
              >
                {t('applyNow')}
              </Link>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-5">
            {[
              ['Campuses', val(stats, 'branches_count')],
              ['Courses', val(stats, 'courses_count')],
              ['Events', val(stats, 'events_count')],
              ['Sports', val(stats, 'sports_count')],
              ['Alumni', val(stats, 'alumni_count')],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl bg-white/10 p-3 text-center">
                <div className="text-xl font-extrabold">{count}</div>
                <div className="text-xs text-blue-100">{label}</div>
              </div>
            ))}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-8 space-y-8">
        {micrositeQ.isError && (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-5 text-sm text-rose-800">
            Verified institution micro-site not found for code <strong>{code}</strong>.
          </div>
        )}

        {branches.length > 0 && (
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><MapPin size={18} className="text-blue-700" /> Campuses &amp; Branches</h2>
            <div className="grid gap-3 sm:grid-cols-3">
              {branches.map((b) => (
                <div key={b.branch_id} className="rounded-xl bg-slate-50 p-3 text-sm">
                  <div className="font-semibold text-slate-900">{val(b, 'name')}</div>
                  <div className="text-xs text-slate-500">{val(b, 'code')} · {val(b, 'city')}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><GraduationCap size={18} className="text-blue-700" /> {t('coursesOffered')} ({courses.length})</h2>
          {courses.length === 0 ? (
            <p className="text-sm text-slate-500">Academic programs will appear here once published.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((c) => (
                <div key={c.course_id} className="rounded-xl border p-3 text-sm">
                  <div className="font-semibold text-slate-900">{val(c, 'name')}</div>
                  <div className="text-xs text-slate-500">{val(c, 'code')} · {val(c, 'grade_level')}</div>
                  {c.description && <p className="mt-1 text-xs text-slate-600">{String(c.description)}</p>}
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><CalendarDays size={18} className="text-indigo-700" /> {t('upcomingEvents')} ({events.length})</h2>
          {events.length === 0 ? (
            <p className="text-sm text-slate-500">No upcoming public events published yet.</p>
          ) : (
            <div className="grid gap-4 sm:grid-cols-2">
              {events.map((ev) => (
                <div key={ev.event_id} className="rounded-xl border p-4 space-y-2">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-800">{val(ev, 'event_category')}</span>
                      <h3 className="mt-1 font-bold text-slate-900">{val(ev, 'title')}</h3>
                    </div>
                    <span className="text-xs font-semibold text-emerald-700">{val(ev, 'price_type')}</span>
                  </div>
                  <p className="text-xs text-slate-600">{val(ev, 'start_date')} · {val(ev, 'venue', 'location')}</p>
                  <div className="flex items-center justify-between pt-1">
                    <span className="text-xs text-slate-500">Ticket tiers: {val(ev, 'ticket_categories_count')} · Photos: {val(ev, 'gallery_count')}</span>
                    <Link to={`/event-register/${ev.event_id}`} className="inline-flex items-center gap-1 rounded-lg bg-indigo-700 px-3 py-1.5 text-xs font-semibold text-white">
                      <Ticket size={13} /> {t('registerTickets')}
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {sports.length > 0 && (
          <section className="rounded-2xl border bg-white p-5">
            <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><Trophy size={18} className="text-amber-600" /> {t('sportsTournaments')} ({sports.length})</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {sports.map((sp) => (
                <div key={sp.sports_tournament_id} className="rounded-xl border p-3 text-sm">
                  <div className="font-semibold text-slate-900">{val(sp, 'tournament_name')}</div>
                  <div className="text-xs text-slate-500">{val(sp, 'sport_name')} · {val(sp, 'division')} · {val(sp, 'status')}</div>
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="rounded-2xl border bg-white p-5">
          <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-slate-900"><ImageIcon size={18} className="text-blue-700" /> {t('eventGallery')} ({gallery.length})</h2>
          {gallery.length === 0 ? (
            <p className="text-sm text-slate-500">Campus event photos from Mana Event Gallery will appear here.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
              {gallery.map((g) => (
                <figure key={g.gallery_id} className="overflow-hidden rounded-xl border bg-slate-50">
                  <img src={String(g.thumbnail_url || g.url)} alt={String(g.caption || g.event_title || 'Campus photo')} className="h-40 w-full object-cover" />
                  <figcaption className="p-2.5 text-xs">
                    <div className="font-semibold text-slate-800">{val(g, 'caption', 'album_name')}</div>
                    <div className="text-slate-500">{val(g, 'event_title')}</div>
                  </figcaption>
                </figure>
              ))}
            </div>
          )}
        </section>
      </main>
    </div>
  );
}
