import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';
import { box, button, card, day, errText, ghost, heading, input, money, studentName, today, useRefresh, val } from './educationPanelKit';
import { Notice } from './EducationNotice';

/**
 * P1 gap panel (Vikku School Management System parity):
 * - library:     late fines, reservations with a hold queue, overdue list
 * - hostel:      roll call by session and the mess menu
 * - transport:   vehicle maintenance, fuel logs and the route allocation overview
 * - health:      nurse visits / injuries and periodic check-ups
 * - admissions:  tests and interviews, document checklist, follow-ups and the flagged pipeline
 * - procurement: vendors, purchase requests with approval and receipt, asset register and maintenance
 * - parent:      what a guardian sees for a child (fines, reservations, health, roll call, mess menu)
 *
 * Authorisation is enforced by the API; an action the signed-in role may not perform comes back as a message.
 */
interface Props {
  institutionId: number;
  mode: 'library' | 'hostel' | 'transport' | 'health' | 'admissions' | 'procurement' | 'parent';
  students?: EducationRecord[];
}

type Setter<T> = (v: T) => void;
const num = (v: string) => (v === '' ? undefined : Number(v));

function useActions(setMsg: Setter<string>) {
  const refresh = useRefresh();
  const done = (text: string) => async () => { setMsg(text); await refresh(); };
  const fail = (e: Error) => setMsg(errText(e));
  return { done, fail };
}

function StudentSelect({ students, value, onChange, label = 'Student' }: { students: EducationRecord[]; value: string; onChange: Setter<string>; label?: string }) {
  return (
    <select aria-label={label} className={`${input} w-full`} value={value} onChange={(e) => onChange(e.target.value)}>
      <option value="">{label}</option>
      {students.map((s) => <option key={String(s.id)} value={String(s.id)}>{studentName(s)}</option>)}
    </select>
  );
}

// ---------------------------------------------------------------- library

function LibrarySection({ institutionId, students }: { institutionId: number; students: EducationRecord[] }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [bookId, setBookId] = useState('');
  const [studentId, setStudentId] = useState('');
  const [cfg, setCfg] = useState({ finePerDay: '', graceDays: '', reservationHoldDays: '' });

  const useLibQ = (key: string, fn: () => Promise<any>) => useQuery({ queryKey: ['education', institutionId, 'lib', key], queryFn: fn, enabled: institutionId > 0, retry: false });
  const booksQ = useLibQ('books', () => educationService.books(institutionId));
  const settingsQ = useLibQ('settings', () => educationService.librarySettings(institutionId));
  const overdueQ = useLibQ('overdue', () => educationService.libraryOverdue(institutionId));
  const reservationsQ = useLibQ('reservations', () => educationService.libraryReservations(institutionId));
  const finesQ = useLibQ('fines', () => educationService.libraryFines(institutionId));

  const reserve = useMutation({ mutationFn: () => educationService.reserveBook(institutionId, Number(bookId), Number(studentId)), onSuccess: done('Book reserved.'), onError: fail });
  const cancel = useMutation({ mutationFn: (id: number) => educationService.cancelReservation(institutionId, id), onSuccess: done('Reservation cancelled.'), onError: fail });
  const settle = useMutation({
    mutationFn: ({ id, status }: { id: number; status: 'PAID' | 'WAIVED' }) => educationService.settleLibraryFine(institutionId, id, status),
    onSuccess: done('Fine updated.'),
    onError: fail,
  });
  const save = useMutation({
    mutationFn: () => educationService.updateLibrarySettings(institutionId, {
      ...(cfg.finePerDay !== '' ? { finePerDay: Number(cfg.finePerDay) } : {}),
      ...(cfg.graceDays !== '' ? { graceDays: Number(cfg.graceDays) } : {}),
      ...(cfg.reservationHoldDays !== '' ? { reservationHoldDays: Number(cfg.reservationHoldDays) } : {}),
    }),
    onSuccess: done('Library settings saved.'),
    onError: fail,
  });

  const s = settingsQ.data ?? {};
  const overdue: EducationRecord[] = overdueQ.data ?? [];
  const reservations: EducationRecord[] = reservationsQ.data ?? [];
  const fines: EducationRecord[] = finesQ.data ?? [];

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Library: Fines, Reservations & Overdue</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={box}>
          <div className={heading}>Fine rules</div>
          <p className="text-xs text-slate-600">Now: {money(s.fine_per_day)} per day, {val(s, 'grace_days')} grace day(s), holds kept {val(s, 'reservation_hold_days')} day(s).</p>
          <div className="grid grid-cols-3 gap-2">
            <input aria-label="Fine per day" type="number" min={0} placeholder="Fine/day" className={input} value={cfg.finePerDay} onChange={(e) => setCfg({ ...cfg, finePerDay: e.target.value })} />
            <input aria-label="Grace days" type="number" min={0} placeholder="Grace" className={input} value={cfg.graceDays} onChange={(e) => setCfg({ ...cfg, graceDays: e.target.value })} />
            <input aria-label="Hold days" type="number" min={1} placeholder="Hold days" className={input} value={cfg.reservationHoldDays} onChange={(e) => setCfg({ ...cfg, reservationHoldDays: e.target.value })} />
          </div>
          <button className={ghost} disabled={save.isPending} onClick={() => save.mutate()}>Save rules</button>
          <div className={`${heading} pt-2`}>Reserve a book</div>
          <select aria-label="Book" className={`${input} w-full`} value={bookId} onChange={(e) => setBookId(e.target.value)}>
            <option value="">Book (copies out only)</option>
            {(booksQ.data ?? []).map((b: EducationRecord) => <option key={String(b.id)} value={String(b.id)}>{val(b, 'title')} ({val(b, 'copies_available')} in)</option>)}
          </select>
          <StudentSelect students={students} value={studentId} onChange={setStudentId} />
          <button className={button} disabled={!bookId || !studentId || reserve.isPending} onClick={() => reserve.mutate()}>Reserve</button>
        </div>

        <div className={`${box} lg:col-span-2`}>
          <div className={heading}>Overdue loans ({overdue.length})</div>
          {overdueQ.isError && <p className="text-xs text-red-700">{errText(overdueQ.error)}</p>}
          <div className="max-h-40 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th>Book</th><th>Student</th><th>Due</th><th>Days late</th><th>Fine if returned today</th></tr></thead>
              <tbody>{overdue.map((o) => <tr key={String(o.loan_id)} className="border-t"><td>{val(o, 'title')}</td><td>{studentName(o)}</td><td>{day(o.due_on)}</td><td>{val(o, 'days_late')}</td><td>{money(o.projected_fine)}</td></tr>)}</tbody>
            </table>
            {!overdue.length && !overdueQ.isLoading && <p className="py-2 text-xs text-slate-400">Nothing overdue.</p>}
          </div>
          <div className={`${heading} pt-2`}>Reservations ({reservations.length})</div>
          <div className="max-h-36 overflow-auto">
            {reservations.map((r) => (
              <div key={String(r.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{val(r, 'title')} - {studentName(r)} - <strong>{val(r, 'status')}</strong>{r.hold_until ? ` (held until ${day(r.hold_until)})` : ''}</span>
                {(r.status === 'QUEUED' || r.status === 'READY') && <button className={ghost} onClick={() => cancel.mutate(Number(r.id))}>Cancel</button>}
              </div>
            ))}
            {!reservations.length && !reservationsQ.isLoading && <p className="py-2 text-xs text-slate-400">No reservations.</p>}
          </div>
          <div className={`${heading} pt-2`}>Fines ({fines.length})</div>
          <div className="max-h-36 overflow-auto">
            {fines.map((f) => (
              <div key={String(f.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{val(f, 'title')} - {studentName(f)} - {money(f.amount)} ({val(f, 'days_overdue')} days) - <strong>{val(f, 'status')}</strong></span>
                {f.status === 'PENDING' && (
                  <span className="space-x-1">
                    <button className={ghost} onClick={() => settle.mutate({ id: Number(f.id), status: 'PAID' })}>Paid</button>
                    <button className={ghost} onClick={() => settle.mutate({ id: Number(f.id), status: 'WAIVED' })}>Waive</button>
                  </span>
                )}
              </div>
            ))}
            {!fines.length && !finesQ.isLoading && <p className="py-2 text-xs text-slate-400">No fines.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- hostel

const ROLL_STATES = ['PRESENT', 'ABSENT', 'ON_LEAVE'] as const;
const MEALS = ['BREAKFAST', 'LUNCH', 'SNACKS', 'DINNER'] as const;

function HostelSection({ institutionId }: { institutionId: number }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [date, setDate] = useState(today());
  const [session, setSession] = useState('NIGHT');
  const [marks, setMarks] = useState<Record<number, string>>({});
  const [menu, setMenu] = useState({ menuDate: today(), meal: 'LUNCH', items: '' });

  const sheetQ = useQuery({ queryKey: ['education', institutionId, 'rollcall', date, session], queryFn: () => educationService.rollCallSheet(institutionId, date, session), enabled: institutionId > 0, retry: false });
  const menuQ = useQuery({ queryKey: ['education', institutionId, 'mess', menu.menuDate], queryFn: () => educationService.messMenu(institutionId, menu.menuDate), enabled: institutionId > 0, retry: false });
  const sheet: EducationRecord[] = sheetQ.data ?? [];
  const statusOf = (r: EducationRecord) => marks[Number(r.allocation_id)] ?? String(r.marked_status ?? (r.on_leave ? 'ON_LEAVE' : ''));

  const save = useMutation({
    mutationFn: () => educationService.markRollCall(institutionId, {
      callDate: date, session,
      entries: sheet.filter((r) => statusOf(r)).map((r) => ({ allocationId: Number(r.allocation_id), status: statusOf(r) })),
    }),
    onSuccess: async (r) => { setMarks({}); await done(`Roll call saved (${r.saved} residents, ${r.absentNotified} parent(s) notified).`)(); },
    onError: fail,
  });
  const markAll = (status: string) => setMarks(Object.fromEntries(sheet.map((r) => [Number(r.allocation_id), status])));
  const saveMenu = useMutation({ mutationFn: () => educationService.setMessMenu(institutionId, menu), onSuccess: async () => { setMenu({ ...menu, items: '' }); await done('Mess menu saved.')(); }, onError: fail });

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Hostel: Roll Call & Mess Menu</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={`${box} lg:col-span-2`}>
          <div className="flex flex-wrap items-center gap-2">
            <div className={heading}>Roll call</div>
            <input aria-label="Roll call date" type="date" max={today()} className={input} value={date} onChange={(e) => { setDate(e.target.value); setMarks({}); }} />
            <select aria-label="Session" className={input} value={session} onChange={(e) => { setSession(e.target.value); setMarks({}); }}>
              <option>MORNING</option><option>EVENING</option><option>NIGHT</option>
            </select>
            <button className={ghost} onClick={() => markAll('PRESENT')}>All present</button>
            <button className={button} disabled={!sheet.length || save.isPending} onClick={() => save.mutate()}>Save roll call</button>
          </div>
          {sheetQ.isError && <p className="text-xs text-red-700">{errText(sheetQ.error)}</p>}
          <div className="max-h-72 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th>Room</th><th>Resident</th><th>Status</th></tr></thead>
              <tbody>
                {sheet.map((r) => (
                  <tr key={String(r.allocation_id)} className="border-t">
                    <td className="py-1">{val(r, 'building')} {val(r, 'room_number')}</td>
                    <td>{studentName(r)}{r.on_leave ? <span className="ml-1 rounded bg-amber-100 px-1 text-amber-800">out-pass</span> : null}</td>
                    <td className="space-x-1">
                      {ROLL_STATES.map((st) => (
                        <button key={st} aria-pressed={statusOf(r) === st} className={`${ghost} ${statusOf(r) === st ? 'bg-blue-50 border-blue-600' : ''}`} onClick={() => setMarks({ ...marks, [Number(r.allocation_id)]: st })}>{st.replace('_', ' ')}</button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!sheet.length && !sheetQ.isLoading && <p className="py-2 text-xs text-slate-400">No active hostel residents.</p>}
          </div>
        </div>
        <div className={box}>
          <div className={heading}>Mess menu</div>
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Menu date" type="date" className={input} value={menu.menuDate} onChange={(e) => setMenu({ ...menu, menuDate: e.target.value })} />
            <select aria-label="Meal" className={input} value={menu.meal} onChange={(e) => setMenu({ ...menu, meal: e.target.value })}>{MEALS.map((m) => <option key={m}>{m}</option>)}</select>
          </div>
          <input aria-label="Menu items" placeholder="Items, e.g. Idli, sambar" maxLength={500} className={`${input} w-full`} value={menu.items} onChange={(e) => setMenu({ ...menu, items: e.target.value })} />
          <button className={button} disabled={!menu.menuDate || !menu.items.trim() || saveMenu.isPending} onClick={() => saveMenu.mutate()}>Save meal</button>
          <div className="max-h-40 overflow-auto text-xs">
            {(menuQ.data ?? []).map((m: EducationRecord, i: number) => <div key={i} className="border-t py-1"><strong>{day(m.menu_date)} {val(m, 'meal')}</strong>: {val(m, 'items')}</div>)}
            {!(menuQ.data ?? []).length && !menuQ.isLoading && <p className="py-2 text-slate-400">No menu for the next 7 days.</p>}
          </div>
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- transport

function TransportSection({ institutionId }: { institutionId: number }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [vehicleId, setVehicleId] = useState('');
  const [maint, setMaint] = useState({ kind: 'SERVICE', serviceDate: today(), cost: '', odometerKm: '', nextDueDate: '', description: '' });
  const [fuel, setFuel] = useState({ fillDate: today(), liters: '', amount: '', odometerKm: '', station: '' });

  const vehiclesQ = useQuery({ queryKey: ['education', institutionId, 'tr-vehicles'], queryFn: () => educationService.transportVehicles(institutionId), enabled: institutionId > 0, retry: false });
  const dueQ = useQuery({ queryKey: ['education', institutionId, 'tr-due'], queryFn: () => educationService.vehicleMaintenanceDue(institutionId, 30), enabled: institutionId > 0, retry: false });
  const fuelQ = useQuery({ queryKey: ['education', institutionId, 'tr-fuel-summary'], queryFn: () => educationService.fuelSummary(institutionId), enabled: institutionId > 0, retry: false });
  const routesQ = useQuery({ queryKey: ['education', institutionId, 'tr-routes'], queryFn: () => educationService.routeOverview(institutionId), enabled: institutionId > 0, retry: false });
  const vehicles: EducationRecord[] = vehiclesQ.data ?? [];

  const addMaint = useMutation({
    mutationFn: () => educationService.addVehicleMaintenance(institutionId, Number(vehicleId), {
      kind: maint.kind, serviceDate: maint.serviceDate, description: maint.description || undefined, cost: maint.cost || undefined,
      odometerKm: num(maint.odometerKm), nextDueDate: maint.nextDueDate || undefined,
    }),
    onSuccess: done('Maintenance recorded.'),
    onError: fail,
  });
  const addFuel = useMutation({
    mutationFn: () => educationService.addFuelLog(institutionId, Number(vehicleId), {
      fillDate: fuel.fillDate, liters: fuel.liters, amount: fuel.amount || undefined, odometerKm: num(fuel.odometerKm), station: fuel.station || undefined,
    }),
    onSuccess: async () => { setFuel({ ...fuel, liters: '', amount: '' }); await done('Fuel fill recorded.')(); },
    onError: fail,
  });

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Transport: Maintenance, Fuel & Route Allocation</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={box}>
          <select aria-label="Vehicle" className={`${input} w-full`} value={vehicleId} onChange={(e) => setVehicleId(e.target.value)}>
            <option value="">Select vehicle</option>
            {vehicles.map((v) => <option key={String(v.id)} value={String(v.id)}>{val(v, 'registration_number')} - {val(v, 'route_name')}</option>)}
          </select>
          {vehiclesQ.isError && <p className="text-xs text-red-700">{errText(vehiclesQ.error)}</p>}
          <div className={heading}>Maintenance</div>
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Kind" className={input} value={maint.kind} onChange={(e) => setMaint({ ...maint, kind: e.target.value })}>
              {['SERVICE', 'REPAIR', 'INSPECTION', 'INSURANCE', 'FITNESS', 'TYRES', 'OTHER'].map((k) => <option key={k}>{k}</option>)}
            </select>
            <input aria-label="Service date" type="date" className={input} value={maint.serviceDate} onChange={(e) => setMaint({ ...maint, serviceDate: e.target.value })} />
            <input aria-label="Cost" type="number" min={0} placeholder="Cost" className={input} value={maint.cost} onChange={(e) => setMaint({ ...maint, cost: e.target.value })} />
            <input aria-label="Odometer" type="number" min={0} placeholder="Odometer km" className={input} value={maint.odometerKm} onChange={(e) => setMaint({ ...maint, odometerKm: e.target.value })} />
          </div>
          <label className="block text-[11px] text-slate-500">Next due<input aria-label="Next due date" type="date" className={`${input} ml-2`} value={maint.nextDueDate} onChange={(e) => setMaint({ ...maint, nextDueDate: e.target.value })} /></label>
          <button className={button} disabled={!vehicleId || addMaint.isPending} onClick={() => addMaint.mutate()}>Record maintenance</button>
          <div className={`${heading} pt-2`}>Fuel fill</div>
          <div className="grid grid-cols-2 gap-2">
            <input aria-label="Fill date" type="date" max={today()} className={input} value={fuel.fillDate} onChange={(e) => setFuel({ ...fuel, fillDate: e.target.value })} />
            <input aria-label="Litres" type="number" min={0} step="0.01" placeholder="Litres" className={input} value={fuel.liters} onChange={(e) => setFuel({ ...fuel, liters: e.target.value })} />
            <input aria-label="Amount" type="number" min={0} placeholder="Amount" className={input} value={fuel.amount} onChange={(e) => setFuel({ ...fuel, amount: e.target.value })} />
            <input aria-label="Fuel odometer" type="number" min={0} placeholder="Odometer km" className={input} value={fuel.odometerKm} onChange={(e) => setFuel({ ...fuel, odometerKm: e.target.value })} />
          </div>
          <button className={button} disabled={!vehicleId || !fuel.liters || addFuel.isPending} onClick={() => addFuel.mutate()}>Record fuel</button>
        </div>

        <div className={`${box} lg:col-span-2`}>
          <div className={heading}>Due within 30 days ({(dueQ.data ?? []).length})</div>
          {(dueQ.data ?? []).map((d: EducationRecord, i: number) => (
            <div key={i} className="flex justify-between border-t py-1 text-xs">
              <span>{val(d, 'registration_number')} - {val(d, 'kind')}</span>
              <span className={Number(d.days_left) < 0 ? 'font-semibold text-red-700' : ''}>{day(d.next_due_date)} ({Number(d.days_left) < 0 ? `${-Number(d.days_left)}d overdue` : `${val(d, 'days_left')}d left`})</span>
            </div>
          ))}
          {!(dueQ.data ?? []).length && !dueQ.isLoading && <p className="text-xs text-slate-400">Nothing due.</p>}

          <div className={`${heading} pt-2`}>Fuel, last 30 days</div>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500"><tr><th>Vehicle</th><th>Fills</th><th>Litres</th><th>Amount</th><th>km/l</th></tr></thead>
            <tbody>{(fuelQ.data ?? []).map((f: EducationRecord) => <tr key={String(f.vehicle_id)} className="border-t"><td>{val(f, 'registration_number')}</td><td>{val(f, 'fills')}</td><td>{money(f.liters)}</td><td>{money(f.amount)}</td><td>{f.km_per_litre ?? '-'}</td></tr>)}</tbody>
          </table>

          <div className={`${heading} pt-2`}>Route allocation</div>
          <table className="w-full text-left text-xs">
            <thead className="text-slate-500"><tr><th>Route</th><th>Vehicles</th><th>Seats</th><th>Students</th><th>Use</th><th>Stops</th></tr></thead>
            <tbody>
              {(routesQ.data ?? []).map((r: EducationRecord) => (
                <tr key={String(r.id)} className="border-t align-top">
                  <td className="py-1">{val(r, 'name')}</td><td>{val(r, 'vehicles')}</td><td>{val(r, 'capacity')}</td><td>{val(r, 'allocated')}</td>
                  <td className={r.over_capacity ? 'font-semibold text-red-700' : ''}>{r.utilisation_percent == null ? '-' : `${r.utilisation_percent}%`}</td>
                  <td>{((r.stops ?? []) as EducationRecord[]).map((s) => `${s.stop} (${s.students})`).join(', ') || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {routesQ.isError && <p className="text-xs text-red-700">{errText(routesQ.error)}</p>}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- health

function HealthSection({ institutionId, students }: { institutionId: number; students: EducationRecord[] }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [visit, setVisit] = useState({ studentId: '', reason: '', treatment: '', outcome: 'RETURNED_TO_CLASS', isInjury: false });
  const [checkup, setCheckup] = useState({ studentId: '', checkupType: 'ANNUAL', checkupDate: today(), heightCm: '', weightKg: '', findings: '', nextDueDate: '' });

  const visitsQ = useQuery({ queryKey: ['education', institutionId, 'nurse-visits'], queryFn: () => educationService.nurseVisits(institutionId), enabled: institutionId > 0, retry: false });
  const dueQ = useQuery({ queryKey: ['education', institutionId, 'checkups-due'], queryFn: () => educationService.healthCheckupsDue(institutionId, 30), enabled: institutionId > 0, retry: false });

  const addVisit = useMutation({
    mutationFn: () => educationService.recordNurseVisit(institutionId, { ...visit, studentId: Number(visit.studentId), treatment: visit.treatment || undefined }),
    onSuccess: async () => { setVisit({ ...visit, reason: '', treatment: '', isInjury: false }); await done('Visit recorded.')(); },
    onError: fail,
  });
  const addCheckup = useMutation({
    mutationFn: () => educationService.recordCheckup(institutionId, {
      ...checkup, studentId: Number(checkup.studentId), heightCm: checkup.heightCm || undefined, weightKg: checkup.weightKg || undefined,
      findings: checkup.findings || undefined, nextDueDate: checkup.nextDueDate || undefined,
    }),
    onSuccess: async () => { setCheckup({ ...checkup, findings: '', heightCm: '', weightKg: '' }); await done('Check-up recorded.')(); },
    onError: fail,
  });
  const visits: EducationRecord[] = visitsQ.data ?? [];

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Health Room: Nurse Visits & Check-ups</h3>
      <Notice text={msg} />
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={box}>
          <div className={heading}>Nurse visit</div>
          <StudentSelect students={students} value={visit.studentId} onChange={(v) => setVisit({ ...visit, studentId: v })} />
          <input aria-label="Reason" placeholder="Reason for visit" maxLength={300} className={`${input} w-full`} value={visit.reason} onChange={(e) => setVisit({ ...visit, reason: e.target.value })} />
          <input aria-label="Treatment" placeholder="Treatment given" maxLength={600} className={`${input} w-full`} value={visit.treatment} onChange={(e) => setVisit({ ...visit, treatment: e.target.value })} />
          <select aria-label="Outcome" className={`${input} w-full`} value={visit.outcome} onChange={(e) => setVisit({ ...visit, outcome: e.target.value })}>
            {['RETURNED_TO_CLASS', 'RESTED', 'PARENT_NOTIFIED', 'SENT_HOME', 'REFERRED'].map((o) => <option key={o}>{o}</option>)}
          </select>
          <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={visit.isInjury} onChange={(e) => setVisit({ ...visit, isInjury: e.target.checked })} /> Injury (parents are notified)</label>
          <button className={button} disabled={!visit.studentId || !visit.reason.trim() || addVisit.isPending} onClick={() => addVisit.mutate()}>Record visit</button>
          <div className={`${heading} pt-2`}>Health check-up</div>
          <StudentSelect students={students} value={checkup.studentId} onChange={(v) => setCheckup({ ...checkup, studentId: v })} />
          <div className="grid grid-cols-2 gap-2">
            <select aria-label="Check-up type" className={input} value={checkup.checkupType} onChange={(e) => setCheckup({ ...checkup, checkupType: e.target.value })}>
              {['ANNUAL', 'DENTAL', 'VISION', 'HEARING', 'VACCINATION', 'OTHER'].map((t) => <option key={t}>{t}</option>)}
            </select>
            <input aria-label="Check-up date" type="date" max={today()} className={input} value={checkup.checkupDate} onChange={(e) => setCheckup({ ...checkup, checkupDate: e.target.value })} />
            <input aria-label="Height cm" type="number" min={0} step="0.1" placeholder="Height cm" className={input} value={checkup.heightCm} onChange={(e) => setCheckup({ ...checkup, heightCm: e.target.value })} />
            <input aria-label="Weight kg" type="number" min={0} step="0.1" placeholder="Weight kg" className={input} value={checkup.weightKg} onChange={(e) => setCheckup({ ...checkup, weightKg: e.target.value })} />
          </div>
          <input aria-label="Findings" placeholder="Findings" maxLength={600} className={`${input} w-full`} value={checkup.findings} onChange={(e) => setCheckup({ ...checkup, findings: e.target.value })} />
          <label className="block text-[11px] text-slate-500">Next due<input aria-label="Next check-up due" type="date" className={`${input} ml-2`} value={checkup.nextDueDate} onChange={(e) => setCheckup({ ...checkup, nextDueDate: e.target.value })} /></label>
          <button className={button} disabled={!checkup.studentId || addCheckup.isPending} onClick={() => addCheckup.mutate()}>Record check-up</button>
        </div>

        <div className={`${box} lg:col-span-2`}>
          <div className={heading}>Recent visits ({visits.length})</div>
          {visitsQ.isError && <p className="text-xs text-red-700">{errText(visitsQ.error)}</p>}
          <div className="max-h-56 overflow-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-slate-500"><tr><th>When</th><th>Student</th><th>Reason</th><th>Outcome</th></tr></thead>
              <tbody>{visits.map((v) => <tr key={String(v.id)} className="border-t"><td className="py-1">{day(v.visit_at)}</td><td>{studentName(v)}</td><td>{v.is_injury ? <strong className="text-red-700">Injury: </strong> : null}{val(v, 'reason')}</td><td>{val(v, 'outcome')}</td></tr>)}</tbody>
            </table>
            {!visits.length && !visitsQ.isLoading && <p className="py-2 text-xs text-slate-400">No visits recorded.</p>}
          </div>
          <div className={`${heading} pt-2`}>Check-ups due within 30 days ({(dueQ.data ?? []).length})</div>
          {(dueQ.data ?? []).map((d: EducationRecord, i: number) => (
            <div key={i} className="flex justify-between border-t py-1 text-xs"><span>{studentName(d)} - {val(d, 'checkup_type')}</span><span className={Number(d.days_left) < 0 ? 'font-semibold text-red-700' : ''}>{day(d.next_due_date)}</span></div>
          ))}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- admissions

function AdmissionsSection({ institutionId }: { institutionId: number }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [flagged, setFlagged] = useState(false);
  const [enquiryId, setEnquiryId] = useState(0);
  const [test, setTest] = useState({ kind: 'ENTRANCE_TEST', scheduledAt: '', venue: '', maxScore: '' });
  const [outcome, setOutcome] = useState({ status: 'COMPLETED', score: '', result: '' });
  const [doc, setDoc] = useState({ docType: '', status: 'REQUIRED', note: '' });
  const [follow, setFollow] = useState({ dueOn: '', note: '' });

  const pipeQ = useQuery({ queryKey: ['education', institutionId, 'pipeline', flagged], queryFn: () => educationService.admissionsPipeline(institutionId, flagged), enabled: institutionId > 0, retry: false });
  const testsQ = useQuery({ queryKey: ['education', institutionId, 'adm-tests', enquiryId], queryFn: () => educationService.admissionTests(institutionId, { enquiryId }), enabled: institutionId > 0 && enquiryId > 0, retry: false });
  const docsQ = useQuery({ queryKey: ['education', institutionId, 'adm-docs', enquiryId], queryFn: () => educationService.admissionDocuments(institutionId, enquiryId), enabled: institutionId > 0 && enquiryId > 0, retry: false });
  const followQ = useQuery({ queryKey: ['education', institutionId, 'adm-follow', enquiryId], queryFn: () => educationService.admissionFollowups(institutionId, enquiryId), enabled: institutionId > 0 && enquiryId > 0, retry: false });

  const schedule = useMutation({
    mutationFn: () => educationService.scheduleAdmissionTest(institutionId, enquiryId, {
      kind: test.kind, scheduledAt: new Date(test.scheduledAt).toISOString(), venue: test.venue || undefined, maxScore: test.maxScore || undefined,
    }),
    onSuccess: async () => { setTest({ ...test, scheduledAt: '', venue: '' }); await done('Scheduled.')(); },
    onError: fail,
  });
  const record = useMutation({
    mutationFn: (id: number) => educationService.admissionTestOutcome(institutionId, id, { status: outcome.status, score: outcome.score || undefined, result: outcome.result || undefined }),
    onSuccess: done('Outcome recorded.'),
    onError: fail,
  });
  const saveDoc = useMutation({
    mutationFn: () => educationService.setAdmissionDocument(institutionId, enquiryId, { docType: doc.docType, status: doc.status, note: doc.note || undefined }),
    onSuccess: async () => { setDoc({ ...doc, docType: '', note: '' }); await done('Document updated.')(); },
    onError: fail,
  });
  const addFollow = useMutation({
    mutationFn: () => educationService.addAdmissionFollowup(institutionId, enquiryId, { dueOn: follow.dueOn, note: follow.note || undefined }),
    onSuccess: async () => { setFollow({ dueOn: '', note: '' }); await done('Follow-up added.')(); },
    onError: fail,
  });
  const complete = useMutation({ mutationFn: (id: number) => educationService.completeAdmissionFollowup(institutionId, id), onSuccess: done('Follow-up completed.'), onError: fail });

  const pipeline: EducationRecord[] = pipeQ.data ?? [];
  const selected = pipeline.find((p) => Number(p.id) === enquiryId);

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Admissions Pipeline: Tests, Documents & Follow-ups</h3>
      <Notice text={msg} />
      <div className="flex items-center gap-3">
        <label className="flex items-center gap-2 text-xs"><input type="checkbox" checked={flagged} onChange={(e) => setFlagged(e.target.checked)} /> Only show flagged (documents pending or follow-up overdue)</label>
      </div>
      {pipeQ.isError && <p className="text-xs text-red-700">{errText(pipeQ.error)}</p>}
      <div className="max-h-56 overflow-auto">
        <table className="w-full text-left text-xs">
          <thead className="text-slate-500"><tr><th>Applicant</th><th>Class</th><th>Status</th><th>Documents</th><th>Next test</th><th>Result</th><th>Follow-up</th><th /></tr></thead>
          <tbody>
            {pipeline.map((p) => (
              <tr key={String(p.id)} className={`border-t ${Number(p.id) === enquiryId ? 'bg-blue-50' : ''}`}>
                <td className="py-1">{val(p, 'applicant_name')} <span className="text-slate-400">{val(p, 'enquiry_code')}</span></td>
                <td>{val(p, 'target_class_name')}</td><td>{val(p, 'status')}</td>
                <td>{Number(p.pending_documents) > 0 ? <span className="rounded bg-amber-100 px-1 text-amber-800">{String(p.pending_documents)} pending</span> : Number(p.tracked_documents) > 0 ? 'Complete' : '-'}</td>
                <td>{p.next_test_at ? String(p.next_test_at).slice(0, 16).replace('T', ' ') : '-'}</td>
                <td>{val(p, 'latest_result')}</td>
                <td className={p.follow_up_overdue ? 'font-semibold text-red-700' : ''}>{day(p.follow_up_on)}{p.follow_up_overdue ? ' (overdue)' : ''}</td>
                <td><button className={ghost} onClick={() => setEnquiryId(Number(p.id))}>Open</button></td>
              </tr>
            ))}
          </tbody>
        </table>
        {!pipeline.length && !pipeQ.isLoading && <p className="py-2 text-xs text-slate-400">No open enquiries{flagged ? ' with flags' : ''}.</p>}
      </div>

      {enquiryId > 0 && (
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={box}>
            <div className={heading}>Tests & interviews: {val(selected, 'applicant_name')}</div>
            <div className="grid grid-cols-2 gap-2">
              <select aria-label="Kind" className={input} value={test.kind} onChange={(e) => setTest({ ...test, kind: e.target.value })}><option>ENTRANCE_TEST</option><option>INTERVIEW</option></select>
              <input aria-label="Scheduled at" type="datetime-local" className={input} value={test.scheduledAt} onChange={(e) => setTest({ ...test, scheduledAt: e.target.value })} />
              <input aria-label="Venue" placeholder="Venue" className={input} value={test.venue} onChange={(e) => setTest({ ...test, venue: e.target.value })} />
              <input aria-label="Max score" type="number" min={1} placeholder="Max score" className={input} value={test.maxScore} onChange={(e) => setTest({ ...test, maxScore: e.target.value })} />
            </div>
            <button className={button} disabled={!test.scheduledAt || schedule.isPending} onClick={() => schedule.mutate()}>Schedule</button>
            <div className="grid grid-cols-3 gap-2 pt-1">
              <select aria-label="Outcome status" className={input} value={outcome.status} onChange={(e) => setOutcome({ ...outcome, status: e.target.value })}><option>COMPLETED</option><option>NO_SHOW</option><option>CANCELLED</option></select>
              <input aria-label="Score" type="number" min={0} placeholder="Score" className={input} value={outcome.score} onChange={(e) => setOutcome({ ...outcome, score: e.target.value })} />
              <select aria-label="Result" className={input} value={outcome.result} onChange={(e) => setOutcome({ ...outcome, result: e.target.value })}><option value="">Result</option><option>PASS</option><option>FAIL</option><option>WAITLIST</option></select>
            </div>
            {(testsQ.data ?? []).map((t: EducationRecord) => (
              <div key={String(t.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{val(t, 'kind')} {String(t.scheduled_at).slice(0, 16).replace('T', ' ')} - <strong>{val(t, 'status')}</strong>{t.score != null ? ` ${t.score}/${val(t, 'max_score')}` : ''} {t.result ?? ''}</span>
                {t.status === 'SCHEDULED' && <button className={ghost} onClick={() => record.mutate(Number(t.id))}>Save outcome</button>}
              </div>
            ))}
          </div>

          <div className={box}>
            <div className={heading}>Document checklist</div>
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Document type" placeholder="e.g. Birth certificate" maxLength={60} className={input} value={doc.docType} onChange={(e) => setDoc({ ...doc, docType: e.target.value })} />
              <select aria-label="Document status" className={input} value={doc.status} onChange={(e) => setDoc({ ...doc, status: e.target.value })}><option>REQUIRED</option><option>RECEIVED</option><option>VERIFIED</option><option>REJECTED</option></select>
            </div>
            <input aria-label="Document note" placeholder="Note (required when rejecting)" maxLength={300} className={`${input} w-full`} value={doc.note} onChange={(e) => setDoc({ ...doc, note: e.target.value })} />
            <button className={button} disabled={!doc.docType.trim() || saveDoc.isPending} onClick={() => saveDoc.mutate()}>Save document</button>
            {(docsQ.data ?? []).map((d: EducationRecord) => (
              <div key={String(d.id)} className="flex justify-between border-t py-1 text-xs"><span>{val(d, 'doc_type')}</span><strong className={d.status === 'REQUIRED' || d.status === 'REJECTED' ? 'text-amber-700' : 'text-emerald-700'}>{val(d, 'status')}</strong></div>
            ))}
          </div>

          <div className={box}>
            <div className={heading}>Follow-ups</div>
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Follow-up due" type="date" className={input} value={follow.dueOn} onChange={(e) => setFollow({ ...follow, dueOn: e.target.value })} />
              <input aria-label="Follow-up note" placeholder="Note" maxLength={500} className={input} value={follow.note} onChange={(e) => setFollow({ ...follow, note: e.target.value })} />
            </div>
            <button className={button} disabled={!follow.dueOn || addFollow.isPending} onClick={() => addFollow.mutate()}>Add follow-up</button>
            {(followQ.data ?? []).map((f: EducationRecord) => (
              <div key={String(f.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{day(f.due_on)} {val(f, 'note')}</span>
                {f.completed_at ? <span className="text-emerald-700">Done</span> : <button className={ghost} onClick={() => complete.mutate(Number(f.id))}>Mark done</button>}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- procurement & assets

type Line = { description: string; quantity: string; unitPrice: string };
const emptyLine: Line = { description: '', quantity: '', unitPrice: '' };

function ProcurementSection({ institutionId }: { institutionId: number }) {
  const [msg, setMsg] = useState('');
  const { done, fail } = useActions(setMsg);
  const [assetMsg, setAssetMsg] = useState('');
  const { done: assetDone, fail: assetFail } = useActions(setAssetMsg);
  const [vendor, setVendor] = useState({ name: '', phone: '', gstNumber: '' });
  const [title, setTitle] = useState('');
  const [vendorId, setVendorId] = useState('');
  const [lines, setLines] = useState<Line[]>([{ ...emptyLine }]);
  const [openId, setOpenId] = useState(0);
  const [received, setReceived] = useState<Record<number, string>>({});
  const [note, setNote] = useState('');
  const [asset, setAsset] = useState({ assetTag: '', name: '', category: '', location: '', purchaseCost: '' });
  const [maint, setMaint] = useState({ assetId: '', kind: 'PREVENTIVE', scheduledOn: today() });

  const vendorsQ = useQuery({ queryKey: ['education', institutionId, 'vendors'], queryFn: () => educationService.vendors(institutionId), enabled: institutionId > 0, retry: false });
  const requestsQ = useQuery({ queryKey: ['education', institutionId, 'purchase-requests'], queryFn: () => educationService.purchaseRequests(institutionId), enabled: institutionId > 0, retry: false });
  const detailQ = useQuery({ queryKey: ['education', institutionId, 'purchase-request', openId], queryFn: () => educationService.purchaseRequest(institutionId, openId), enabled: institutionId > 0 && openId > 0, retry: false });
  const assetsQ = useQuery({ queryKey: ['education', institutionId, 'assets'], queryFn: () => educationService.assets(institutionId), enabled: institutionId > 0, retry: false });
  const dueQ = useQuery({ queryKey: ['education', institutionId, 'asset-due'], queryFn: () => educationService.assetMaintenance(institutionId, { dueOnly: true }), enabled: institutionId > 0, retry: false });

  const addVendor = useMutation({ mutationFn: () => educationService.createVendor(institutionId, { ...vendor, phone: vendor.phone || undefined, gstNumber: vendor.gstNumber || undefined }), onSuccess: async () => { setVendor({ name: '', phone: '', gstNumber: '' }); await done('Vendor added.')(); }, onError: fail });
  const createRequest = useMutation({
    mutationFn: () => educationService.createPurchaseRequest(institutionId, {
      title, vendorId: vendorId ? Number(vendorId) : undefined,
      lines: lines.filter((l) => l.description.trim()).map((l) => ({ description: l.description, quantity: l.quantity, unitPrice: l.unitPrice || undefined })),
    }),
    onSuccess: async (r) => { setTitle(''); setLines([{ ...emptyLine }]); setOpenId(Number(r.id)); await done('Request saved as draft.')(); },
    onError: fail,
  });
  const act = useMutation({
    mutationFn: ({ action, payload }: { action: 'submit' | 'decision' | 'order' | 'receive' | 'cancel'; payload?: EducationRecord }) => educationService.purchaseRequestAction(institutionId, openId, action, payload ?? {}),
    onSuccess: async () => { setNote(''); setReceived({}); await done('Request updated.')(); },
    onError: fail,
  });
  const addAsset = useMutation({ mutationFn: () => educationService.createAsset(institutionId, { ...asset, category: asset.category || undefined, location: asset.location || undefined, purchaseCost: asset.purchaseCost || undefined }), onSuccess: async () => { setAsset({ assetTag: '', name: '', category: '', location: '', purchaseCost: '' }); await assetDone('Asset registered.')(); }, onError: assetFail });
  const setAssetStatus = useMutation({ mutationFn: ({ id, status }: { id: number; status: string }) => educationService.updateAsset(institutionId, id, { status }), onSuccess: assetDone('Asset updated.'), onError: assetFail });
  const schedule = useMutation({ mutationFn: () => educationService.scheduleAssetMaintenance(institutionId, Number(maint.assetId), { kind: maint.kind, scheduledOn: maint.scheduledOn }), onSuccess: assetDone('Maintenance scheduled.'), onError: assetFail });
  const completeMaint = useMutation({ mutationFn: (id: number) => educationService.completeAssetMaintenance(institutionId, id), onSuccess: assetDone('Maintenance completed.'), onError: assetFail });

  const requests: EducationRecord[] = requestsQ.data ?? [];
  const detail = detailQ.data as EducationRecord | undefined;
  const detailLines: EducationRecord[] = detail?.lines ?? [];
  const assets: EducationRecord[] = assetsQ.data ?? [];

  return (
    <>
      <section className={`mt-4 ${card}`}>
        <h3 className="text-lg font-bold">Procurement: Vendors & Purchase Requests</h3>
        <Notice text={msg} />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={box}>
            <div className={heading}>New purchase request</div>
            <input aria-label="Request title" placeholder="Title" maxLength={200} className={`${input} w-full`} value={title} onChange={(e) => setTitle(e.target.value)} />
            <select aria-label="Vendor" className={`${input} w-full`} value={vendorId} onChange={(e) => setVendorId(e.target.value)}>
              <option value="">Vendor (optional until ordering)</option>
              {(vendorsQ.data ?? []).filter((v: EducationRecord) => v.active).map((v: EducationRecord) => <option key={String(v.id)} value={String(v.id)}>{val(v, 'name')}</option>)}
            </select>
            {lines.map((l, i) => (
              <div key={i} className="grid grid-cols-5 gap-1">
                <input aria-label={`Line ${i + 1} description`} placeholder="Item" className={`${input} col-span-3`} value={l.description} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, description: e.target.value } : x)))} />
                <input aria-label={`Line ${i + 1} quantity`} type="number" min={0} placeholder="Qty" className={input} value={l.quantity} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, quantity: e.target.value } : x)))} />
                <input aria-label={`Line ${i + 1} price`} type="number" min={0} placeholder="Price" className={input} value={l.unitPrice} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, unitPrice: e.target.value } : x)))} />
              </div>
            ))}
            <div className="space-x-2">
              <button className={ghost} onClick={() => setLines([...lines, { ...emptyLine }])}>Add line</button>
              <button className={button} disabled={!title.trim() || !lines.some((l) => l.description.trim() && Number(l.quantity) > 0) || createRequest.isPending} onClick={() => createRequest.mutate()}>Save draft</button>
            </div>
            <div className={`${heading} pt-2`}>Vendors ({(vendorsQ.data ?? []).length})</div>
            <div className="grid grid-cols-3 gap-1">
              <input aria-label="Vendor name" placeholder="Name" className={input} value={vendor.name} onChange={(e) => setVendor({ ...vendor, name: e.target.value })} />
              <input aria-label="Vendor phone" placeholder="Phone" className={input} value={vendor.phone} onChange={(e) => setVendor({ ...vendor, phone: e.target.value })} />
              <input aria-label="Vendor GST" placeholder="GST no." className={input} value={vendor.gstNumber} onChange={(e) => setVendor({ ...vendor, gstNumber: e.target.value })} />
            </div>
            <button className={ghost} disabled={!vendor.name.trim() || addVendor.isPending} onClick={() => addVendor.mutate()}>Add vendor</button>
          </div>

          <div className={`${box} lg:col-span-2`}>
            <div className={heading}>Requests ({requests.length})</div>
            {requestsQ.isError && <p className="text-xs text-red-700">{errText(requestsQ.error)}</p>}
            <div className="max-h-40 overflow-auto">
              {requests.map((r) => (
                <button key={String(r.id)} onClick={() => setOpenId(Number(r.id))} className={`flex w-full justify-between border-t py-1 text-left text-xs ${Number(r.id) === openId ? 'bg-blue-50' : ''}`}>
                  <span>{val(r, 'request_no')} - {val(r, 'title')}</span><span>{money(r.total_estimate)} - <strong>{val(r, 'status')}</strong></span>
                </button>
              ))}
              {!requests.length && !requestsQ.isLoading && <p className="py-2 text-xs text-slate-400">No purchase requests.</p>}
            </div>
            {detail && (
              <div className="space-y-2 border-t pt-2">
                <div className="text-xs font-semibold">{val(detail, 'request_no')} - {val(detail, 'status')} {detail.vendor_name ? `- ${detail.vendor_name}` : ''}{detail.decision_note ? ` (${detail.decision_note})` : ''}</div>
                {detailLines.map((l) => (
                  <div key={String(l.id)} className="flex items-center justify-between text-xs">
                    <span>{val(l, 'description')} x {val(l, 'quantity')} @ {money(l.unit_price)} - received {val(l, 'received_quantity')}</span>
                    {detail.status === 'ORDERED' && <input aria-label={`Receive line ${l.id}`} type="number" min={0} placeholder="Receive qty" className={`${input} w-24`} value={received[Number(l.id)] ?? ''} onChange={(e) => setReceived({ ...received, [Number(l.id)]: e.target.value })} />}
                  </div>
                ))}
                <input aria-label="Decision note" placeholder="Decision note (required when rejecting)" className={`${input} w-full`} value={note} onChange={(e) => setNote(e.target.value)} />
                <div className="flex flex-wrap gap-2">
                  {detail.status === 'DRAFT' && <button className={button} onClick={() => act.mutate({ action: 'submit' })}>Submit</button>}
                  {detail.status === 'SUBMITTED' && <>
                    <button className={button} onClick={() => act.mutate({ action: 'decision', payload: { decision: 'APPROVED', note: note || undefined } })}>Approve</button>
                    <button className={ghost} onClick={() => act.mutate({ action: 'decision', payload: { decision: 'REJECTED', note } })}>Reject</button>
                  </>}
                  {detail.status === 'APPROVED' && <button className={button} onClick={() => act.mutate({ action: 'order', payload: vendorId ? { vendorId: Number(vendorId) } : {} })}>Mark ordered</button>}
                  {detail.status === 'ORDERED' && <button className={button} disabled={!Object.values(received).some((v) => Number(v) > 0)} onClick={() => act.mutate({ action: 'receive', payload: { lines: Object.entries(received).filter(([, v]) => Number(v) > 0).map(([lineId, quantity]) => ({ lineId: Number(lineId), quantity: Number(quantity) })) } })}>Record receipt</button>}
                  {['DRAFT', 'SUBMITTED', 'APPROVED'].includes(String(detail.status)) && <button className={ghost} onClick={() => act.mutate({ action: 'cancel' })}>Cancel request</button>}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className={`mt-4 ${card}`}>
        <h3 className="text-lg font-bold">Asset Register & Maintenance</h3>
        <Notice text={assetMsg} />
        <div className="grid gap-4 lg:grid-cols-3">
          <div className={box}>
            <div className={heading}>Register an asset</div>
            <div className="grid grid-cols-2 gap-2">
              <input aria-label="Asset tag" placeholder="Tag, e.g. PRJ-001" maxLength={60} className={input} value={asset.assetTag} onChange={(e) => setAsset({ ...asset, assetTag: e.target.value })} />
              <input aria-label="Asset name" placeholder="Name" maxLength={180} className={input} value={asset.name} onChange={(e) => setAsset({ ...asset, name: e.target.value })} />
              <input aria-label="Asset category" placeholder="Category" className={input} value={asset.category} onChange={(e) => setAsset({ ...asset, category: e.target.value })} />
              <input aria-label="Asset location" placeholder="Location" className={input} value={asset.location} onChange={(e) => setAsset({ ...asset, location: e.target.value })} />
              <input aria-label="Purchase cost" type="number" min={0} placeholder="Purchase cost" className={input} value={asset.purchaseCost} onChange={(e) => setAsset({ ...asset, purchaseCost: e.target.value })} />
            </div>
            <button className={button} disabled={!asset.assetTag.trim() || !asset.name.trim() || addAsset.isPending} onClick={() => addAsset.mutate()}>Register</button>
            <div className={`${heading} pt-2`}>Schedule maintenance</div>
            <div className="grid grid-cols-3 gap-1">
              <select aria-label="Asset" className={input} value={maint.assetId} onChange={(e) => setMaint({ ...maint, assetId: e.target.value })}>
                <option value="">Asset</option>{assets.filter((a) => a.status !== 'RETIRED').map((a) => <option key={String(a.id)} value={String(a.id)}>{val(a, 'asset_tag')}</option>)}
              </select>
              <select aria-label="Maintenance kind" className={input} value={maint.kind} onChange={(e) => setMaint({ ...maint, kind: e.target.value })}><option>PREVENTIVE</option><option>REPAIR</option><option>CALIBRATION</option><option>OTHER</option></select>
              <input aria-label="Scheduled on" type="date" className={input} value={maint.scheduledOn} onChange={(e) => setMaint({ ...maint, scheduledOn: e.target.value })} />
            </div>
            <button className={ghost} disabled={!maint.assetId || schedule.isPending} onClick={() => schedule.mutate()}>Schedule</button>
          </div>
          <div className={`${box} lg:col-span-2`}>
            <div className={heading}>Assets ({assets.length})</div>
            {assetsQ.isError && <p className="text-xs text-red-700">{errText(assetsQ.error)}</p>}
            <div className="max-h-44 overflow-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-slate-500"><tr><th>Tag</th><th>Name</th><th>Location</th><th>Status</th><th>Next maintenance</th></tr></thead>
                <tbody>
                  {assets.map((a) => (
                    <tr key={String(a.id)} className="border-t">
                      <td className="py-1">{val(a, 'asset_tag')}</td><td>{val(a, 'name')}</td><td>{val(a, 'location')}</td>
                      <td>
                        <select aria-label={`Status of ${a.asset_tag}`} className={input} value={String(a.status)} disabled={a.status === 'RETIRED'} onChange={(e) => setAssetStatus.mutate({ id: Number(a.id), status: e.target.value })}>
                          {['IN_USE', 'IN_STORE', 'UNDER_MAINTENANCE', 'RETIRED'].map((s) => <option key={s}>{s}</option>)}
                        </select>
                      </td>
                      <td>{day(a.next_maintenance_on)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {!assets.length && !assetsQ.isLoading && <p className="py-2 text-xs text-slate-400">No assets registered.</p>}
            </div>
            <div className={`${heading} pt-2`}>Maintenance due in 14 days ({(dueQ.data ?? []).length})</div>
            {(dueQ.data ?? []).map((m: EducationRecord) => (
              <div key={String(m.id)} className="flex items-center justify-between border-t py-1 text-xs">
                <span>{val(m, 'asset_tag')} - {val(m, 'kind')} on {day(m.scheduled_on)}</span>
                <button className={ghost} onClick={() => completeMaint.mutate(Number(m.id))}>Mark done</button>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

// ---------------------------------------------------------------- guardian view

function ParentSection({ institutionId }: { institutionId: number }) {
  const [childId, setChildId] = useState('');
  const parentQ = useQuery({ queryKey: ['education', 'parent-dashboard'], queryFn: () => educationService.dashboard('parents'), retry: false });
  const children = ((parentQ.data?.children ?? []) as EducationRecord[]).filter((c) => Number(c.institution_id) === institutionId);
  const sid = Number(childId || children[0]?.student_id || 0);
  const on = institutionId > 0 && sid > 0;
  const finesQ = useQuery({ queryKey: ['education', institutionId, 'p-fines', sid], queryFn: () => educationService.libraryFines(institutionId, { studentId: sid }), enabled: on, retry: false });
  const resQ = useQuery({ queryKey: ['education', institutionId, 'p-res', sid], queryFn: () => educationService.libraryReservations(institutionId, { studentId: sid }), enabled: on, retry: false });
  const visitsQ = useQuery({ queryKey: ['education', institutionId, 'p-visits', sid], queryFn: () => educationService.nurseVisits(institutionId, { studentId: sid }), enabled: on, retry: false });
  const checkQ = useQuery({ queryKey: ['education', institutionId, 'p-checks', sid], queryFn: () => educationService.healthCheckups(institutionId, sid), enabled: on, retry: false });
  const rollQ = useQuery({ queryKey: ['education', institutionId, 'p-roll', sid], queryFn: () => educationService.rollCallHistory(institutionId, sid), enabled: on, retry: false });
  const menuQ = useQuery({ queryKey: ['education', institutionId, 'p-menu'], queryFn: () => educationService.messMenu(institutionId), enabled: institutionId > 0, retry: false });

  if (!children.length) return null;
  const list = (rows: EducationRecord[] | undefined, render: (r: EducationRecord, i: number) => string, empty: string) => (
    <div className="max-h-32 overflow-auto text-xs">
      {(rows ?? []).map((r, i) => <div key={i} className="border-t py-1">{render(r, i)}</div>)}
      {!(rows ?? []).length && <p className="py-1 text-slate-400">{empty}</p>}
    </div>
  );

  return (
    <section className={`mt-4 ${card}`}>
      <h3 className="text-lg font-bold">Campus: Library, Health, Hostel & Mess</h3>
      <select aria-label="Child" className={`${input} w-64`} value={String(sid)} onChange={(e) => setChildId(e.target.value)}>
        {children.map((c) => <option key={String(c.student_id)} value={String(c.student_id)}>{studentName(c)}</option>)}
      </select>
      <div className="grid gap-4 lg:grid-cols-3">
        <div className={box}>
          <div className={heading}>Library fines</div>
          {list(finesQ.data, (f) => `${val(f, 'title')} - ${money(f.amount)} - ${val(f, 'status')}`, 'No fines.')}
          <div className={heading}>Reservations</div>
          {list(resQ.data, (r) => `${val(r, 'title')} - ${val(r, 'status')}${r.hold_until ? ` (hold until ${day(r.hold_until)})` : ''}`, 'No reservations.')}
        </div>
        <div className={box}>
          <div className={heading}>Health room visits</div>
          {list(visitsQ.data, (v) => `${day(v.visit_at)} - ${v.is_injury ? 'Injury: ' : ''}${val(v, 'reason')} (${val(v, 'outcome')})`, 'No visits.')}
          <div className={heading}>Check-ups</div>
          {list(checkQ.data, (c) => `${day(c.checkup_date)} - ${val(c, 'checkup_type')}${c.findings ? `: ${c.findings}` : ''}`, 'No check-ups.')}
        </div>
        <div className={box}>
          <div className={heading}>Hostel roll call (30 days)</div>
          {list(rollQ.data, (r) => `${day(r.call_date)} ${val(r, 'session')} - ${val(r, 'status')}`, 'No roll call records.')}
          <div className={heading}>Mess menu (7 days)</div>
          {list(menuQ.data, (m) => `${day(m.menu_date)} ${val(m, 'meal')}: ${val(m, 'items')}`, 'No menu published.')}
        </div>
      </div>
    </section>
  );
}

export function EducationP1OperationsPanel({ institutionId, mode, students = [] }: Props) {
  if (institutionId <= 0) return null;
  switch (mode) {
    case 'library': return <LibrarySection institutionId={institutionId} students={students} />;
    case 'hostel': return <HostelSection institutionId={institutionId} />;
    case 'transport': return <TransportSection institutionId={institutionId} />;
    case 'health': return <HealthSection institutionId={institutionId} students={students} />;
    case 'admissions': return <AdmissionsSection institutionId={institutionId} />;
    case 'procurement': return <ProcurementSection institutionId={institutionId} />;
    default: return <ParentSection institutionId={institutionId} />;
  }
}
