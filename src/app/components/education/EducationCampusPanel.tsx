import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  branches: EducationRecord[];
  students: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationCampusPanel({ institutionId, branches, students }: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const [branchId, setBranchId] = useState<number>(0);
  const [studentId, setStudentId] = useState<number>(0);
  const bid = branchId || Number(branches[0]?.id ?? 0);
  const sid = studentId || Number(students[0]?.id ?? 0);

  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', copies: '1' });
  const [loanForm, setLoanForm] = useState({ bookId: '', dueOn: '' });
  const [returnLoanId, setReturnLoanId] = useState('');
  const [roomForm, setRoomForm] = useState({ building: '', roomNumber: '', capacity: '2' });
  const [allocRoomId, setAllocRoomId] = useState('');
  const [releaseAllocId, setReleaseAllocId] = useState('');
  const [routeForm, setRouteForm] = useState({ code: '', name: '' });
  const [vehicleForm, setVehicleForm] = useState({ routeId: '', registrationNumber: '', capacity: '40', driverName: '' });
  const [gpsForm, setGpsForm] = useState({ vehicleId: '', latitude: '', longitude: '' });
  const [assignRouteId, setAssignRouteId] = useState('');
  const [visitorForm, setVisitorForm] = useState({ visitorName: '', phone: '', purpose: '' });
  const [visitorId, setVisitorId] = useState('');
  const [invForm, setInvForm] = useState({ sku: '', name: '', reorderLevel: '5' });
  const [movForm, setMovForm] = useState({ itemId: '', movementType: 'RECEIPT', quantity: '1' });
  const [canteenForm, setCanteenForm] = useState({ name: '', price: '' });
  const [orderItemId, setOrderItemId] = useState('');
  const [canteenOrderId, setCanteenOrderId] = useState('');
  const [deviceForm, setDeviceForm] = useState({ deviceCode: '', integrationType: 'RFID' });
  const [credForm, setCredForm] = useState({ method: 'RFID', credential: '' });
  const [deviceSecretOut, setDeviceSecretOut] = useState('');
  const [compForm, setCompForm] = useState({ userId: '', monthlySalary: '', effectiveFrom: '' });
  const [payrollMonth, setPayrollMonth] = useState('');
  const [payrollRunId, setPayrollRunId] = useState('');
  const [payoutRef, setPayoutRef] = useState('');
  const [hostelLeaveForm, setHostelLeaveForm] = useState({ leaveType: 'OUTING', reason: '', destination: '', startsAt: '', expectedReturnAt: '' });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const booksQ = useQuery({ queryKey: ['education', institutionId, 'books'], queryFn: () => educationService.books(institutionId), enabled: institutionId > 0, retry: false });
  const roomsQ = useQuery({ queryKey: ['education', institutionId, 'rooms', bid], queryFn: () => educationService.hostelRooms(institutionId, bid), enabled: bid > 0, retry: false });
  const allocsQ = useQuery({ queryKey: ['education', institutionId, 'allocs'], queryFn: () => educationService.hostelAllocations(institutionId), enabled: institutionId > 0, retry: false });
  const routesQ = useQuery({ queryKey: ['education', institutionId, 'routes'], queryFn: () => educationService.routes(institutionId), enabled: institutionId > 0, retry: false });
  const invQ = useQuery({ queryKey: ['education', institutionId, 'inv', bid], queryFn: () => educationService.inventoryItems(institutionId, bid), enabled: bid > 0, retry: false });
  const canteenQ = useQuery({ queryKey: ['education', institutionId, 'canteen'], queryFn: () => educationService.canteenItems(institutionId), enabled: institutionId > 0, retry: false });
  const ordersQ = useQuery({ queryKey: ['education', institutionId, 'canteen-orders'], queryFn: () => educationService.canteenOrders(institutionId), enabled: institutionId > 0, retry: false });
  const payrollQ = useQuery({ queryKey: ['education', institutionId, 'payroll'], queryFn: () => educationService.payrollRuns(institutionId), enabled: institutionId > 0, retry: false });
  const hostelLeavesQ = useQuery({ queryKey: ['education', institutionId, 'hostel-leaves'], queryFn: () => educationService.hostelLeaves(institutionId), enabled: institutionId > 0, retry: false });
  const payrollLinesQ = useQuery({ queryKey: ['education', institutionId, 'payroll-lines', payrollRunId], queryFn: () => educationService.payrollLines(institutionId, Number(payrollRunId)), enabled: institutionId > 0 && Number(payrollRunId) > 0, retry: false });

  const addBook = useEducationMutation(() => educationService.addBook(institutionId, { ...bookForm, copies: Number(bookForm.copies) }), 'Library book added.');
  const issueBook = useEducationMutation(() => educationService.issueBook(institutionId, Number(loanForm.bookId), { studentId: sid, dueOn: loanForm.dueOn }), 'Book loaned.');
  const returnBook = useEducationMutation(() => educationService.returnBook(institutionId, Number(returnLoanId)), 'Book returned.');
  const addRoom = useEducationMutation(() => educationService.createRoom(institutionId, { branchId: bid, building: roomForm.building, roomNumber: roomForm.roomNumber, capacity: Number(roomForm.capacity) }), 'Hostel room created.');
  const allocBed = useEducationMutation(() => educationService.allocateBed(institutionId, Number(allocRoomId), sid), 'Bed allocated.');
  const releaseBed = useEducationMutation(() => educationService.releaseBed(institutionId, Number(releaseAllocId)), 'Bed released.');
  const addRoute = useEducationMutation(() => educationService.createRoute(institutionId, { branchId: bid, code: routeForm.code, name: routeForm.name }), 'Transport route created.');
  const addVehicle = useEducationMutation(() => educationService.createVehicle(institutionId, Number(vehicleForm.routeId), { registrationNumber: vehicleForm.registrationNumber, capacity: Number(vehicleForm.capacity), driverName: vehicleForm.driverName }), 'Vehicle created.');
  const assignBus = useEducationMutation(() => educationService.assignTransport(institutionId, Number(assignRouteId), sid, {}), 'Student assigned to route.');
  const pushGps = useEducationMutation(() => educationService.updateVehicleLocation(institutionId, Number(gpsForm.vehicleId), { latitude: Number(gpsForm.latitude), longitude: Number(gpsForm.longitude), recordedAt: new Date().toISOString() }), 'GPS ping recorded.');
  const addVisitor = useEducationMutation(() => educationService.issueVisitor(institutionId, visitorForm), 'Visitor pass created.');
  const checkIn = useEducationMutation(() => educationService.checkInVisitor(institutionId, Number(visitorId)), 'Visitor checked in.');
  const checkOut = useEducationMutation(() => educationService.checkOutVisitor(institutionId, Number(visitorId)), 'Visitor checked out.');
  const addInv = useEducationMutation(() => educationService.createInventoryItem(institutionId, { branchId: bid, sku: invForm.sku, name: invForm.name, reorderLevel: Number(invForm.reorderLevel) }), 'Inventory item created.');
  const moveInv = useEducationMutation(() => educationService.recordInventoryMovement(institutionId, Number(movForm.itemId), { movementType: movForm.movementType, quantity: Number(movForm.quantity) }), 'Inventory movement recorded.');
  const addCanteen = useEducationMutation(() => educationService.createCanteenItem(institutionId, { name: canteenForm.name, price: Number(canteenForm.price) }), 'Canteen item added.');
  const orderCanteen = useEducationMutation(() => educationService.placeCanteenOrder(institutionId, sid, [{ itemId: Number(orderItemId), quantity: 1 }]), 'Canteen order placed.');
  const fulfillCanteen = useEducationMutation(() => educationService.updateCanteenOrderStatus(institutionId, Number(canteenOrderId), 'FULFILLED'), 'Canteen order updated.');
  const regDevice = useMutation({
    mutationFn: () => educationService.registerDevice(institutionId, { branchId: bid, deviceCode: deviceForm.deviceCode, integrationType: deviceForm.integrationType }),
    onSuccess: async (res) => { setDeviceSecretOut(String(res.deviceSecret ?? '')); setMsg('Device registered.'); await invalidate(); },
    onError: (e: Error) => setMsg(e.message),
  });
  const regCred = useEducationMutation(() => educationService.registerDeviceCredential(institutionId, sid, credForm), 'Student credential registered.');
  const setComp = useEducationMutation(() => educationService.setStaffCompensation(institutionId, Number(compForm.userId), { monthlySalary: Number(compForm.monthlySalary), effectiveFrom: compForm.effectiveFrom }), 'Staff compensation saved.');
  const runPayroll = useEducationMutation(() => educationService.createPayrollRun(institutionId, payrollMonth), 'Payroll run created.');
  const approvePayroll = useEducationMutation(() => educationService.payrollAction(institutionId, Number(payrollRunId), 'APPROVE'), 'Payroll approved.');
  const payPayroll = useEducationMutation(() => educationService.payrollAction(institutionId, Number(payrollRunId), 'PAY', { paymentReference: payoutRef, paymentMethod: 'BANK_TRANSFER' }), 'Payroll marked paid.');
  const reqHostelLeave = useEducationMutation(() => educationService.createHostelLeave(institutionId, {
    studentId: sid,
    leaveType: hostelLeaveForm.leaveType,
    reason: hostelLeaveForm.reason,
    destination: hostelLeaveForm.destination,
    startsAt: hostelLeaveForm.startsAt,
    expectedReturnAt: hostelLeaveForm.expectedReturnAt,
  }), 'Hostel leave requested.');
  const actHostelLeave = (leaveId: number, action: 'review' | 'checkout' | 'checkin', decision?: string) =>
    educationService.hostelLeaveAction(institutionId, leaveId, action, decision ? { decision } : undefined)
      .then(async () => { setMsg(`Hostel leave ${action} completed.`); await invalidate(); })
      .catch((e: Error) => setMsg(e.message));

  return (
    <div className="mt-6 space-y-4">
      <div className="flex flex-wrap gap-3 rounded-xl border bg-slate-50 p-4">
        <select value={bid} onChange={(e) => setBranchId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Branch</option>{branches.map((b) => <option key={b.id} value={b.id}>{val(b, 'name')}</option>)}</select>
        <select value={sid} onChange={(e) => setStudentId(Number(e.target.value))} className="rounded-lg border bg-white px-3 py-2 text-sm"><option value="">Student</option>{students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')} {val(s, 'family_name', 'familyName')}</option>)}</select>
      </div>
      {msg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{msg}</div>}

      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Library ({(booksQ.data ?? []).length} books)</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Book title" value={bookForm.title} onChange={(e) => setBookForm((p) => ({ ...p, title: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Author" value={bookForm.author} onChange={(e) => setBookForm((p) => ({ ...p, author: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!bookForm.title} onClick={() => addBook.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add book</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <input placeholder="Book ID" value={loanForm.bookId} onChange={(e) => setLoanForm((p) => ({ ...p, bookId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={loanForm.dueOn} onChange={(e) => setLoanForm((p) => ({ ...p, dueOn: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sid || !loanForm.bookId || !loanForm.dueOn} onClick={() => issueBook.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Loan</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Loan ID" value={returnLoanId} onChange={(e) => setReturnLoanId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!returnLoanId} onClick={() => returnBook.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Return book</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Hostel ({(roomsQ.data ?? []).length} rooms Â· {(allocsQ.data ?? []).length} allocations)</h4>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Building" value={roomForm.building} onChange={(e) => setRoomForm((p) => ({ ...p, building: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Room #" value={roomForm.roomNumber} onChange={(e) => setRoomForm((p) => ({ ...p, roomNumber: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Cap" value={roomForm.capacity} onChange={(e) => setRoomForm((p) => ({ ...p, capacity: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!bid || !roomForm.building || !roomForm.roomNumber} onClick={() => addRoom.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add room</button>
          </div>
          <div className="flex gap-2 border-t pt-2">
            <input placeholder="Room ID" value={allocRoomId} onChange={(e) => setAllocRoomId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sid || !allocRoomId} onClick={() => allocBed.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Allocate bed</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Allocation ID" value={releaseAllocId} onChange={(e) => setReleaseAllocId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!releaseAllocId} onClick={() => releaseBed.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Release</button>
          </div>
          <div className="border-t pt-2 space-y-2">
            <div className="text-xs font-semibold text-slate-700">Hostel Out-Pass / Leave ({(hostelLeavesQ.data ?? []).length})</div>
            <div className="grid gap-2 sm:grid-cols-3">
              <select value={hostelLeaveForm.leaveType} onChange={(e) => setHostelLeaveForm((p) => ({ ...p, leaveType: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs">
                <option value="OUTING">OUTING</option><option value="HOME_VISIT">HOME_VISIT</option><option value="MEDICAL">MEDICAL</option><option value="EMERGENCY">EMERGENCY</option>
              </select>
              <input placeholder="Reason" value={hostelLeaveForm.reason} onChange={(e) => setHostelLeaveForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Destination" value={hostelLeaveForm.destination} onChange={(e) => setHostelLeaveForm((p) => ({ ...p, destination: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Starts (ISO offset)" value={hostelLeaveForm.startsAt} onChange={(e) => setHostelLeaveForm((p) => ({ ...p, startsAt: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <input placeholder="Return (ISO offset)" value={hostelLeaveForm.expectedReturnAt} onChange={(e) => setHostelLeaveForm((p) => ({ ...p, expectedReturnAt: e.target.value }))} className="rounded-lg border px-2 py-1.5 text-xs" />
              <button disabled={!sid || !hostelLeaveForm.reason || !hostelLeaveForm.startsAt || !hostelLeaveForm.expectedReturnAt} onClick={() => reqHostelLeave.mutate()} className="rounded-lg border px-2 py-1.5 text-xs font-semibold">Request pass</button>
            </div>
            {(hostelLeavesQ.data ?? []).slice(0, 4).map((l) => (
              <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 rounded bg-slate-50 px-2.5 py-1.5 text-xs">
                <span>#{l.id} {val(l, 'given_name')} ({val(l, 'leave_type')}) Â· <strong>{val(l, 'status')}</strong></span>
                <div className="flex gap-1">
                  {val(l, 'status') === 'PENDING' && <button onClick={() => actHostelLeave(Number(l.id), 'review', 'APPROVED')} className="rounded border px-2 py-0.5 text-[11px] font-semibold text-emerald-700">Approve</button>}
                  {val(l, 'status') === 'APPROVED' && <button onClick={() => actHostelLeave(Number(l.id), 'checkout')} className="rounded border px-2 py-0.5 text-[11px] font-semibold text-blue-700">Check out</button>}
                  {val(l, 'status') === 'CHECKED_OUT' && <button onClick={() => actHostelLeave(Number(l.id), 'checkin')} className="rounded border px-2 py-0.5 text-[11px] font-semibold text-indigo-700">Return in</button>}
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Transport & GPS ({(routesQ.data ?? []).length} routes)</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Route code" value={routeForm.code} onChange={(e) => setRouteForm((p) => ({ ...p, code: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Route name" value={routeForm.name} onChange={(e) => setRouteForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!bid || !routeForm.code || !routeForm.name} onClick={() => addRoute.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add route</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <input placeholder="Route ID" value={vehicleForm.routeId} onChange={(e) => setVehicleForm((p) => ({ ...p, routeId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Reg #" value={vehicleForm.registrationNumber} onChange={(e) => setVehicleForm((p) => ({ ...p, registrationNumber: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!vehicleForm.routeId || !vehicleForm.registrationNumber} onClick={() => addVehicle.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add vehicle</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Vehicle ID" value={gpsForm.vehicleId} onChange={(e) => setGpsForm((p) => ({ ...p, vehicleId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Lat" value={gpsForm.latitude} onChange={(e) => setGpsForm((p) => ({ ...p, latitude: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Lng" value={gpsForm.longitude} onChange={(e) => setGpsForm((p) => ({ ...p, longitude: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!gpsForm.vehicleId || !gpsForm.latitude} onClick={() => pushGps.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Ping GPS</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Assign route ID" value={assignRouteId} onChange={(e) => setAssignRouteId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sid || !assignRouteId} onClick={() => assignBus.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Assign student</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Visitors & Inventory ({(invQ.data ?? []).length} items)</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Visitor name" value={visitorForm.visitorName} onChange={(e) => setVisitorForm((p) => ({ ...p, visitorName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Purpose" value={visitorForm.purpose} onChange={(e) => setVisitorForm((p) => ({ ...p, purpose: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!visitorForm.visitorName || !visitorForm.purpose} onClick={() => addVisitor.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Issue pass</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Visitor ID" value={visitorId} onChange={(e) => setVisitorId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!visitorId} onClick={() => checkIn.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Check in</button>
            <button disabled={!visitorId} onClick={() => checkOut.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Check out</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <input placeholder="SKU" value={invForm.sku} onChange={(e) => setInvForm((p) => ({ ...p, sku: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Item name" value={invForm.name} onChange={(e) => setInvForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!bid || !invForm.sku || !invForm.name} onClick={() => addInv.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add item</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Item ID" value={movForm.itemId} onChange={(e) => setMovForm((p) => ({ ...p, itemId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={movForm.movementType} onChange={(e) => setMovForm((p) => ({ ...p, movementType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="RECEIPT">RECEIPT</option><option value="ISSUE">ISSUE</option><option value="ADJUSTMENT">ADJUSTMENT</option></select>
            <input placeholder="Qty" value={movForm.quantity} onChange={(e) => setMovForm((p) => ({ ...p, quantity: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!movForm.itemId} onClick={() => moveInv.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Move stock</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">Canteen ({(canteenQ.data ?? []).length} items Â· {(ordersQ.data ?? []).length} orders)</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Menu item" value={canteenForm.name} onChange={(e) => setCanteenForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Price" value={canteenForm.price} onChange={(e) => setCanteenForm((p) => ({ ...p, price: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!canteenForm.name || !canteenForm.price} onClick={() => addCanteen.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Add item</button>
          </div>
          <div className="flex gap-2 border-t pt-2">
            <input placeholder="Item ID" value={orderItemId} onChange={(e) => setOrderItemId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sid || !orderItemId} onClick={() => orderCanteen.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Place order</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Order ID" value={canteenOrderId} onChange={(e) => setCanteenOrderId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!canteenOrderId} onClick={() => fulfillCanteen.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Mark fulfilled</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-2">
          <h4 className="font-bold">RFID/Biometric Devices & Staff Payroll ({(payrollQ.data ?? []).length} runs)</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Device code" value={deviceForm.deviceCode} onChange={(e) => setDeviceForm((p) => ({ ...p, deviceCode: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={deviceForm.integrationType} onChange={(e) => setDeviceForm((p) => ({ ...p, integrationType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="RFID">RFID</option><option value="BIOMETRIC">BIOMETRIC</option></select>
            <button disabled={!bid || !deviceForm.deviceCode} onClick={() => regDevice.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Register device</button>
          </div>
          {deviceSecretOut && <div className="rounded bg-amber-50 p-2 text-xs break-all"><strong>Device secret:</strong> {deviceSecretOut}</div>}
          <div className="flex gap-2">
            <input placeholder="Student credential token" value={credForm.credential} onChange={(e) => setCredForm((p) => ({ ...p, credential: e.target.value }))} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!sid || !credForm.credential} onClick={() => regCred.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Bind credential</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Staff user ID" value={compForm.userId} onChange={(e) => setCompForm((p) => ({ ...p, userId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Salary" value={compForm.monthlySalary} onChange={(e) => setCompForm((p) => ({ ...p, monthlySalary: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={compForm.effectiveFrom} onChange={(e) => setCompForm((p) => ({ ...p, effectiveFrom: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!compForm.userId || !compForm.monthlySalary || !compForm.effectiveFrom} onClick={() => setComp.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Set salary</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input type="date" value={payrollMonth} onChange={(e) => setPayrollMonth(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!payrollMonth} onClick={() => runPayroll.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Create run</button>
            <input placeholder="Run ID" value={payrollRunId} onChange={(e) => setPayrollRunId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!payrollRunId} onClick={() => approvePayroll.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Approve</button>
          </div>
          <div className="flex gap-2">
            <input placeholder="Payout ref" value={payoutRef} onChange={(e) => setPayoutRef(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!payrollRunId || !payoutRef} onClick={() => payPayroll.mutate()} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Mark paid</button>
          </div>
          {(payrollLinesQ.data ?? []).length > 0 && (
            <div className="space-y-1 pt-2 border-t text-xs">
              {(payrollLinesQ.data ?? []).slice(0, 5).map((ln) => (
                <div key={ln.id} className="flex items-center justify-between rounded bg-slate-50 px-2.5 py-1.5">
                  <span>{val(ln, 'full_name', 'email')} Â· Net â‚¹{val(ln, 'net_amount')} ({val(ln, 'status')})</span>
                  <button onClick={() => educationService.downloadPayslipPdf(institutionId, Number(payrollRunId), Number(ln.id))} className="rounded border px-2 py-0.5 font-semibold text-blue-700">Payslip PDF</button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
