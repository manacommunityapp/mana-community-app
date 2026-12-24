import type { FulfilmentGroupStatus, ProductRecallDto } from '../../../../types/freshVendor';

/** A batch can be recorded or corrected until the group is closed. */
export function canRecordBatch(status: FulfilmentGroupStatus): boolean {
  return status !== 'DELIVERED' && status !== 'CANCELLED';
}

export function batchErrorMessage(err: unknown, batchNumber: string): string {
  const { status, message } = (err ?? {}) as { status?: number; message?: string };
  if (status === 404) return `No batch with the number ${batchNumber} was found.`;
  return message || 'The batch could not be saved. Please try again.';
}

/** Processing again retries only the refunds that are still owed. */
export function canProcessRefunds(recall: ProductRecallDto): boolean {
  return recall.status === 'INITIATED' || (recall.refundsPending ?? 0) > 0;
}

export function refundResultMessage(recall: ProductRecallDto): string {
  const owed = recall.refundsPending ?? 0;
  if (owed === 0) return 'All refunds for this recall have been paid.';
  return `${owed} ${owed === 1 ? 'refund is' : 'refunds are'} still owed. Process refunds again to retry.`;
}
