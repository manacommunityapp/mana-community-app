import { describe, expect, it } from 'vitest';
import type { ProductRecallDto } from '../../../../types/freshVendor';
import { batchErrorMessage, canProcessRefunds, canRecordBatch, refundResultMessage } from './freshRecallUtils';

const recall = (fields: Partial<ProductRecallDto>) => fields as ProductRecallDto;

describe('freshRecallUtils', () => {
  it('locks the batch once a group is delivered or cancelled', () => {
    expect(canRecordBatch('PACKED')).toBe(true);
    expect(canRecordBatch('DELIVERED')).toBe(false);
    expect(canRecordBatch('CANCELLED')).toBe(false);
  });

  it('explains why a batch was refused', () => {
    expect(batchErrorMessage({ status: 404, message: 'FoodProductionBatch not found' }, 'B1')).toContain('B1');
    expect(batchErrorMessage({ status: 409, message: 'Batch B1 is QUARANTINED and cannot be packed' }, 'B1')).toContain('QUARANTINED');
    expect(batchErrorMessage(undefined, 'B1')).toContain('try again');
  });

  it('keeps refunds available while any are owed', () => {
    expect(canProcessRefunds(recall({ status: 'INITIATED', refundsPending: 0 }))).toBe(true);
    expect(canProcessRefunds(recall({ status: 'NOTIFIED', refundsPending: 2 }))).toBe(true);
    expect(canProcessRefunds(recall({ status: 'COMPLETED', refundsPending: 0 }))).toBe(false);
  });

  it('never claims every refund was paid when some failed', () => {
    expect(refundResultMessage(recall({ refundsPending: 0 }))).toContain('All refunds');
    expect(refundResultMessage(recall({ refundsPending: 1 }))).toContain('1 refund is still owed');
    expect(refundResultMessage(recall({ refundsPending: 3 }))).toContain('3 refunds are still owed');
  });
});
