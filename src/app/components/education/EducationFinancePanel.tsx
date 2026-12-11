import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { educationService, type EducationRecord } from '../../../services/education/educationService';

interface Props {
  institutionId: number;
  years: EducationRecord[];
  students: EducationRecord[];
}

const val = (r: EducationRecord | undefined, ...keys: string[]) => {
  for (const k of keys) if (r?.[k] !== undefined && r?.[k] !== null && r?.[k] !== '') return String(r[k]);
  return 'â€”';
};

export function EducationFinancePanel({ institutionId, years, students }: Props) {
  const qc = useQueryClient();
  const [msg, setMsg] = useState('');
  const [structureName, setStructureName] = useState('');
  const [structureYearId, setStructureYearId] = useState('');
  const [structureId, setStructureId] = useState('');
  const [lineForm, setLineForm] = useState({ feeCode: 'TUITION', description: 'Tuition Fee', amount: '' });
  const [instForm, setInstForm] = useState({ name: 'Annual', dueDate: '', percentage: '100' });
  const [awardForm, setAwardForm] = useState({ studentId: '', academicYearId: '', awardType: 'SCHOLARSHIP', description: '', amount: '' });
  const [reviewAwardId, setReviewAwardId] = useState('');
  const [invoiceStudentId, setInvoiceStudentId] = useState('');
  const [invoiceStructId, setInvoiceStructId] = useState('');
  const [paymentForm, setPaymentForm] = useState({ feeInvoiceId: '', amount: '', method: 'UPI', reference: '', gatewayProvider: 'CASHFREE' });
  const [lastGatewayOrder, setLastGatewayOrder] = useState<EducationRecord | null>(null);
  const [verifyPaymentId, setVerifyPaymentId] = useState('');
  const [gatewayPayId, setGatewayPayId] = useState('');
  const [gatewaySig, setGatewaySig] = useState('');
  const [refundForm, setRefundForm] = useState({ feeInvoiceId: '', amount: '', reason: '' });
  const [reviewRefundForm, setReviewRefundForm] = useState({ refundId: '', decision: 'APPROVE', paymentReference: '' });
  const [expenseForm, setExpenseForm] = useState({ category: 'UTILITIES', description: '', amount: '', reference: '' });
  const [progForm, setProgForm] = useState({ name: '', providerName: '', scope: 'NETWORK', awardType: 'SCHOLARSHIP', amount: '', applicationDeadline: '' });
  const [applyProgId, setApplyProgId] = useState('');
  const [progStmt, setProgStmt] = useState('');
  const [reviewAppForm, setReviewAppForm] = useState({ applicationId: '', status: 'AWARDED' });

  const invalidate = () => qc.invalidateQueries({ queryKey: ['education'] });
  const useEducationMutation = (fn: () => Promise<any>, ok: string) =>
    useMutation({ mutationFn: fn, onSuccess: async () => { setMsg(ok); await invalidate(); }, onError: (e: Error) => setMsg(e.message) });

  const ledgerQ = useQuery({ queryKey: ['education', institutionId, 'ledger'], queryFn: () => educationService.ledgerEntries(institutionId), enabled: institutionId > 0, retry: false });
  const expensesQ = useQuery({ queryKey: ['education', institutionId, 'expenses'], queryFn: () => educationService.expenses(institutionId), enabled: institutionId > 0, retry: false });
  const structsQ = useQuery({ queryKey: ['education', institutionId, 'fee-structs'], queryFn: () => educationService.feeStructures(institutionId), enabled: institutionId > 0, retry: false });
  const awardsQ = useQuery({ queryKey: ['education', institutionId, 'fee-awards'], queryFn: () => educationService.feeAwards(institutionId), enabled: institutionId > 0, retry: false });
  const netProgsQ = useQuery({ queryKey: ['education', 'scholarship-programs'], queryFn: educationService.networkScholarshipPrograms, enabled: institutionId > 0, retry: false });
  const progAppsQ = useQuery({ queryKey: ['education', institutionId, 'schol-apps', applyProgId], queryFn: () => educationService.scholarshipApplications(institutionId, Number(applyProgId)), enabled: !!applyProgId && institutionId > 0, retry: false });
  const invPayQ = useQuery({ queryKey: ['education', institutionId, 'inv-pays', paymentForm.feeInvoiceId], queryFn: () => educationService.invoicePayments(institutionId, Number(paymentForm.feeInvoiceId)), enabled: !!paymentForm.feeInvoiceId && institutionId > 0, retry: false });
  const checkoutOptsQ = useQuery({ queryKey: ['education', institutionId, 'checkout-options'], queryFn: () => educationService.checkoutOptions(institutionId), enabled: institutionId > 0, retry: false });

  const createStruct = useMutation({
    mutationFn: () => educationService.createFeeStructure(institutionId, { academicYearId: Number(structureYearId || years[0]?.id), name: structureName }),
    onSuccess: async (res) => { setStructureId(String(res.id ?? '')); setMsg(`Fee structure #${res.id} created.`); await invalidate(); },
    onError: (e: Error) => setMsg(e.message),
  });
  const addLine = useEducationMutation(() => educationService.addFeeLine(institutionId, Number(structureId), { ...lineForm, amount: Number(lineForm.amount) }), 'Fee line added.');
  const setInst = useEducationMutation(() => educationService.setInstallments(institutionId, Number(structureId), [{ name: instForm.name, dueDate: instForm.dueDate, percentage: Number(instForm.percentage) }]), 'Installment plan saved.');
  const activateStruct = useEducationMutation(() => educationService.activateFeeStructure(institutionId, Number(structureId)), 'Fee structure activated.');
  const requestAward = useEducationMutation(() => educationService.requestFeeAward(institutionId, Number(awardForm.studentId || students[0]?.id), {
    academicYearId: Number(awardForm.academicYearId || years[0]?.id), awardType: awardForm.awardType, description: awardForm.description, amount: Number(awardForm.amount),
  }), 'Scholarship/concession requested.');
  const approveAward = useEducationMutation(() => educationService.reviewFeeAward(institutionId, Number(reviewAwardId), { status: 'APPROVED' }), 'Award approved.');
  const issueInv = useEducationMutation(() => educationService.issueInvoice(institutionId, Number(invoiceStudentId || students[0]?.id), { structureId: Number(invoiceStructId || structureId) }), 'Fee invoice issued.');
  const recPayment = useMutation({
    mutationFn: () => educationService.recordFeePayment(institutionId, Number(paymentForm.feeInvoiceId), {
      amount: Number(paymentForm.amount),
      method: paymentForm.method,
      ...(paymentForm.method === 'GATEWAY'
        ? { gatewayProvider: paymentForm.gatewayProvider || String(checkoutOptsQ.data?.primaryGateway ?? 'CASHFREE') }
        : { reference: paymentForm.reference }),
    }),
    onSuccess: async (res) => {
      if (paymentForm.method === 'GATEWAY') setLastGatewayOrder(res);
      setVerifyPaymentId(String(res.id ?? ''));
      setMsg(paymentForm.method === 'GATEWAY'
        ? `Gateway order created via ${val(res, 'gatewayProvider', 'gateway_provider')} (Payment #${res.id}).`
        : 'Fee payment recorded.');
      await invalidate();
    },
    onError: (e: Error) => setMsg(e.message),
  });
  const verifyPay = useEducationMutation(() => educationService.verifyFeePayment(institutionId, Number(verifyPaymentId), {
    decision: 'VERIFY',
    ...(gatewayPayId ? { gatewayPaymentId: gatewayPayId, gatewaySignature: gatewaySig } : {}),
  }), 'Payment verified & posted to ledger.');
  const createProg = useEducationMutation(() => educationService.createScholarshipProgram(institutionId, {
    academicYearId: Number(years[0]?.id), name: progForm.name, providerName: progForm.providerName, scope: progForm.scope,
    awardType: progForm.awardType, amount: Number(progForm.amount), applicationDeadline: progForm.applicationDeadline,
  }), 'Scholarship program published.');
  const applyProg = useEducationMutation(() => educationService.applyScholarship(Number(applyProgId), Number(students[0]?.id), progStmt), 'Scholarship application submitted.');
  const revApp = useEducationMutation(() => educationService.reviewScholarshipApplication(institutionId, Number(reviewAppForm.applicationId), { status: reviewAppForm.status }), 'Scholarship application updated.');
  const reqRefund = useEducationMutation(() => educationService.requestRefund(institutionId, Number(refundForm.feeInvoiceId), { amount: Number(refundForm.amount), reason: refundForm.reason }), 'Refund requested.');
  const revRefund = useEducationMutation(() => educationService.reviewRefund(institutionId, Number(reviewRefundForm.refundId), { decision: reviewRefundForm.decision, ...(reviewRefundForm.paymentReference ? { paymentReference: reviewRefundForm.paymentReference } : {}) }), 'Refund updated.');
  const refreshRefund = useEducationMutation(() => educationService.refreshGatewayRefund(institutionId, Number(reviewRefundForm.refundId)), 'Gateway refund status refreshed.');
  const recExpense = useEducationMutation(() => educationService.recordExpense(institutionId, { ...expenseForm, amount: Number(expenseForm.amount) }), 'Expense recorded.');

  return (
    <div className="mt-6 space-y-4">
      {msg && <div className="rounded-xl border border-blue-200 bg-blue-50 px-4 py-2 text-sm text-blue-900">{msg}</div>}
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Fee Structures & Installments</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <select value={structureYearId} onChange={(e) => setStructureYearId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Academic year</option>{years.map((y) => <option key={y.id} value={y.id}>{val(y, 'name')}</option>)}</select>
            <input placeholder="Structure name" value={structureName} onChange={(e) => setStructureName(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!structureName || createStruct.isPending} onClick={() => createStruct.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Create</button>
          </div>
          <div className="flex flex-wrap gap-1 text-xs">
            {(structsQ.data ?? []).map((st) => (
              <button key={st.id} onClick={() => setStructureId(String(st.id))} className={`rounded border px-2 py-1 ${structureId === String(st.id) ? 'border-blue-700 bg-blue-50 font-semibold' : 'bg-slate-50'}`}>
                #{st.id} {val(st, 'name')} ({val(st, 'status')})
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Struct ID" value={structureId} onChange={(e) => setStructureId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Code" value={lineForm.feeCode} onChange={(e) => setLineForm((p) => ({ ...p, feeCode: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Amount" value={lineForm.amount} onChange={(e) => setLineForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!structureId || !lineForm.amount} onClick={() => addLine.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Add line</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Plan name" value={instForm.name} onChange={(e) => setInstForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={instForm.dueDate} onChange={(e) => setInstForm((p) => ({ ...p, dueDate: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!structureId || !instForm.dueDate} onClick={() => setInst.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Set 100% plan</button>
            <button disabled={!structureId} onClick={() => activateStruct.mutate()} className="rounded-lg bg-emerald-700 px-3 py-2 text-xs font-semibold text-white">Activate</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Scholarships, Concessions & Invoices</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            <select value={awardForm.studentId} onChange={(e) => setAwardForm((p) => ({ ...p, studentId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="">Student</option>{students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')}</option>)}</select>
            <select value={awardForm.awardType} onChange={(e) => setAwardForm((p) => ({ ...p, awardType: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="SCHOLARSHIP">SCHOLARSHIP</option><option value="CONCESSION">CONCESSION</option></select>
            <input placeholder="Description" value={awardForm.description} onChange={(e) => setAwardForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Amount" value={awardForm.amount} onChange={(e) => setAwardForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!awardForm.description || !awardForm.amount} onClick={() => requestAward.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Request award</button>
            <div className="flex gap-2">
              <input placeholder="Award ID" value={reviewAwardId} onChange={(e) => setReviewAwardId(e.target.value)} className="flex-1 rounded-lg border px-3 py-2 text-sm" />
              <button disabled={!reviewAwardId} onClick={() => approveAward.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Approve</button>
            </div>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <select value={invoiceStudentId} onChange={(e) => setInvoiceStudentId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Student</option>{students.map((s) => <option key={s.id} value={s.id}>{val(s, 'given_name', 'givenName')}</option>)}</select>
            <input placeholder="Structure ID" value={invoiceStructId} onChange={(e) => setInvoiceStructId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button onClick={() => issueInv.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Issue invoice</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h4 className="font-bold">Payments &amp; Refunds</h4>
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-800">
              Primary PG: {val(checkoutOptsQ.data, 'primaryGateway')} ({((checkoutOptsQ.data?.gatewayOptions as string[]) ?? ['CASHFREE']).join(', ')})
            </span>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Fee Inv ID" value={paymentForm.feeInvoiceId} onChange={(e) => setPaymentForm((p) => ({ ...p, feeInvoiceId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Amount" value={paymentForm.amount} onChange={(e) => setPaymentForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={paymentForm.method} onChange={(e) => setPaymentForm((p) => ({ ...p, method: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="UPI">UPI</option><option value="CASH">CASH</option><option value="BANK_TRANSFER">BANK_TRANSFER</option><option value="CHEQUE">CHEQUE</option><option value="GATEWAY">GATEWAY (Online)</option></select>
            {paymentForm.method === 'GATEWAY' ? (
              <select value={paymentForm.gatewayProvider} onChange={(e) => setPaymentForm((p) => ({ ...p, gatewayProvider: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm">
                <option value="CASHFREE">CASHFREE (Primary)</option>
                <option value="RAZORPAY">RAZORPAY</option>
              </select>
            ) : (
              <input placeholder="Ref" value={paymentForm.reference} onChange={(e) => setPaymentForm((p) => ({ ...p, reference: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            )}
            <button disabled={!paymentForm.feeInvoiceId || !paymentForm.amount} onClick={() => recPayment.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">{paymentForm.method === 'GATEWAY' ? `Initiate ${paymentForm.gatewayProvider}` : 'Record payment'}</button>
            <input placeholder="Payment ID" value={verifyPaymentId} onChange={(e) => setVerifyPaymentId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!verifyPaymentId} onClick={() => verifyPay.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Verify</button>
            <input placeholder="Gateway Pay ID (Razorpay / optional CF)" value={gatewayPayId} onChange={(e) => setGatewayPayId(e.target.value)} className="rounded-lg border px-3 py-2 text-xs sm:col-span-2" />
            <input placeholder="Gateway Signature (Razorpay only)" value={gatewaySig} onChange={(e) => setGatewaySig(e.target.value)} className="rounded-lg border px-3 py-2 text-xs sm:col-span-2" />
          </div>
          {lastGatewayOrder && (
            <div className="rounded-lg bg-indigo-50 p-2 text-xs text-indigo-900">
              Order <strong>{val(lastGatewayOrder, 'reference')}</strong> ({val(lastGatewayOrder, 'gatewayProvider', 'gateway_provider')})
              {lastGatewayOrder.paymentSessionId ? ` Â· Session: ${String(lastGatewayOrder.paymentSessionId)}` : ''}
              {lastGatewayOrder.gatewayKeyId ? ` Â· Key: ${String(lastGatewayOrder.gatewayKeyId)}` : ''}
            </div>
          )}
          {(invPayQ.data?.length ?? 0) > 0 && (
            <div className="text-xs text-slate-600">
              Invoice payments: {(invPayQ.data ?? []).map((p) => `#${p.id} ${val(p, 'method')} â‚¹${val(p, 'amount')} (${val(p, 'status')})`).join(' Â· ')}
            </div>
          )}
          <div className="flex flex-wrap gap-1 text-xs">
            {(structsQ.data ?? []).map((st) => (
              <button key={st.id} onClick={() => setStructureId(String(st.id))} className={`rounded border px-2 py-1 ${structureId === String(st.id) ? 'border-blue-700 bg-blue-50 font-semibold' : 'bg-slate-50'}`}>
                #{st.id} {val(st, 'name')} ({val(st, 'status')})
              </button>
            ))}
          </div>
          <div className="grid gap-2 sm:grid-cols-4 border-t pt-2">
            <input placeholder="Fee Inv ID" value={refundForm.feeInvoiceId} onChange={(e) => setRefundForm((p) => ({ ...p, feeInvoiceId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Amount" value={refundForm.amount} onChange={(e) => setRefundForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Reason" value={refundForm.reason} onChange={(e) => setRefundForm((p) => ({ ...p, reason: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!refundForm.feeInvoiceId || !refundForm.amount || !refundForm.reason} onClick={() => reqRefund.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Request refund</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-4">
            <input placeholder="Refund ID" value={reviewRefundForm.refundId} onChange={(e) => setReviewRefundForm((p) => ({ ...p, refundId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={reviewRefundForm.decision} onChange={(e) => setReviewRefundForm((p) => ({ ...p, decision: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="APPROVE">APPROVE</option><option value="REJECT">REJECT</option><option value="PAY">PAY</option></select>
            <button disabled={!reviewRefundForm.refundId} onClick={() => revRefund.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Review</button>
            <button disabled={!reviewRefundForm.refundId} onClick={() => refreshRefund.mutate()} className="rounded-lg border px-3 py-2 text-xs font-semibold">Refresh gateway</button>
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3">
          <h4 className="font-bold">Expenses & Institution General Ledger</h4>
          <div className="grid gap-2 sm:grid-cols-2">
            <input placeholder="Category" value={expenseForm.category} onChange={(e) => setExpenseForm((p) => ({ ...p, category: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Description" value={expenseForm.description} onChange={(e) => setExpenseForm((p) => ({ ...p, description: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Amount" value={expenseForm.amount} onChange={(e) => setExpenseForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Reference" value={expenseForm.reference} onChange={(e) => setExpenseForm((p) => ({ ...p, reference: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!expenseForm.description || !expenseForm.amount || !expenseForm.reference} onClick={() => recExpense.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white sm:col-span-2">Record expense</button>
          </div>
          <div className="text-xs text-slate-600">Expenses: {(expensesQ.data ?? []).length} Â· Ledger postings: {(ledgerQ.data ?? []).length}</div>
          <div className="max-h-28 overflow-y-auto space-y-1 text-xs">
            {(ledgerQ.data ?? []).slice(0, 10).map((l) => <div key={l.id} className="flex justify-between rounded bg-slate-50 px-2 py-1"><span>{val(l, 'account_code')} {val(l, 'description')}</span><span>DR {val(l, 'debit')} / CR {val(l, 'credit')}</span></div>)}
          </div>
        </div>

        <div className="rounded-xl border bg-white p-4 space-y-3 lg:col-span-2">
          <h4 className="font-bold">Public & Institution Scholarship Programs ({(netProgsQ.data ?? []).length}) Â· Fee Awards ({(awardsQ.data ?? []).length})</h4>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Program name" value={progForm.name} onChange={(e) => setProgForm((p) => ({ ...p, name: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input placeholder="Provider / Sponsor" value={progForm.providerName} onChange={(e) => setProgForm((p) => ({ ...p, providerName: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={progForm.scope} onChange={(e) => setProgForm((p) => ({ ...p, scope: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="NETWORK">NETWORK (Public)</option><option value="INSTITUTION">INSTITUTION</option></select>
            <input placeholder="Grant amount (INR)" value={progForm.amount} onChange={(e) => setProgForm((p) => ({ ...p, amount: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <input type="date" value={progForm.applicationDeadline} onChange={(e) => setProgForm((p) => ({ ...p, applicationDeadline: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!progForm.name || !progForm.providerName || !progForm.amount || !progForm.applicationDeadline} onClick={() => createProg.mutate()} className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Publish program</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3 border-t pt-2">
            <select value={applyProgId} onChange={(e) => setApplyProgId(e.target.value)} className="rounded-lg border px-3 py-2 text-sm"><option value="">Select scholarship program</option>{(netProgsQ.data ?? []).map((p) => <option key={p.id} value={p.id}>{val(p, 'name')} (â‚¹{val(p, 'amount')})</option>)}</select>
            <input placeholder="Student statement" value={progStmt} onChange={(e) => setProgStmt(e.target.value)} className="rounded-lg border px-3 py-2 text-sm" />
            <button disabled={!applyProgId || !students[0]?.id} onClick={() => applyProg.mutate()} className="rounded-lg border px-3 py-2 text-sm font-semibold">Apply for student</button>
          </div>
          <div className="grid gap-2 sm:grid-cols-3">
            <input placeholder="Application ID" value={reviewAppForm.applicationId} onChange={(e) => setReviewAppForm((p) => ({ ...p, applicationId: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm" />
            <select value={reviewAppForm.status} onChange={(e) => setReviewAppForm((p) => ({ ...p, status: e.target.value }))} className="rounded-lg border px-3 py-2 text-sm"><option value="SHORTLISTED">SHORTLISTED</option><option value="AWARDED">AWARDED</option><option value="REJECTED">REJECTED</option></select>
            <button disabled={!reviewAppForm.applicationId} onClick={() => revApp.mutate()} className="rounded-lg bg-emerald-700 px-3 py-2 text-sm font-semibold text-white">Review application</button>
          </div>
          {(progAppsQ.data?.length ?? 0) > 0 && (
            <div className="text-xs text-slate-600">Program applications: {(progAppsQ.data ?? []).map((a) => `#${a.id} ${val(a, 'given_name')} (${val(a, 'status')})`).join(' Â· ')}</div>
          )}
        </div>
      </div>
    </div>
  );
}
