
import { Types } from 'mongoose';
import { TicketCounter } from '../models/TicketCounter.js';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function generateTicketNumber(
  organizationId: Types.ObjectId,
): Promise<string> {
  let counter;

  try {
    counter = await TicketCounter.findOneAndUpdate(
      { organizationId },
      { $inc: { sequence: 1 } },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      },
    );
  } catch (error) {
    // Another request may have created the counter first.
    // Retry as an update against the now-existing document.
    if (!isDuplicateKeyError(error)) {
      throw error;
    }

    counter = await TicketCounter.findOneAndUpdate(
      { organizationId },
      { $inc: { sequence: 1 } },
      { new: true },
    );
  }

  if (!counter) {
    throw new Error('Unable to generate ticket number.');
  }

  const sequence = String(counter.sequence).padStart(6, '0');

  return `SF-${sequence}`;
}
