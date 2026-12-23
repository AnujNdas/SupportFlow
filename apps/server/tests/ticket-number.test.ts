
import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import mongoose from 'mongoose';

import {
  connectDatabase,
  disconnectDatabase,
} from '../src/config/database.js';

import { Organization } from '../src/models/Organization.js';
import { TicketCounter } from '../src/models/TicketCounter.js';

import {
  generateTicketNumber,
} from '../src/services/ticket-number.service.js';

describe('Ticket Number Service', () => {
  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error(
        'Safety check failed: tests are not connected to supportflow_test',
      );
    }

    await Organization.init();
    await TicketCounter.init();
  });

  beforeEach(async () => {
    await TicketCounter.deleteMany({});
    await Organization.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  async function createTestOrganization(name: string, slug: string) {
    const userId = new mongoose.Types.ObjectId();

    return Organization.create({
      name,
      slug,
      ownerId: userId,
      status: 'active',
      settings: {
        timezone: 'Asia/Kolkata',
      },
    });
  }

  it('generates sequential ticket numbers for one organization', async () => {
    const organization = await createTestOrganization(
      'Ticket Number Test',
      'ticket-number-test',
    );

    const first = await generateTicketNumber(organization._id);
    const second = await generateTicketNumber(organization._id);
    const third = await generateTicketNumber(organization._id);

    expect(first).toBe('SF-000001');
    expect(second).toBe('SF-000002');
    expect(third).toBe('SF-000003');
  });

  it('maintains independent counters for different organizations', async () => {
    const organizationA = await createTestOrganization(
      'Organization A',
      'organization-a',
    );

    const organizationB = await createTestOrganization(
      'Organization B',
      'organization-b',
    );

    const firstA = await generateTicketNumber(organizationA._id);
    const firstB = await generateTicketNumber(organizationB._id);
    const secondA = await generateTicketNumber(organizationA._id);

    expect(firstA).toBe('SF-000001');
    expect(firstB).toBe('SF-000001');
    expect(secondA).toBe('SF-000002');
  });

  it('generates unique numbers during concurrent requests', async () => {
    const organization = await createTestOrganization(
      'Concurrent Test',
      'concurrent-test',
    );

    const results = await Promise.all(
      Array.from(
        { length: 20 },
        () => generateTicketNumber(organization._id),
      ),
    );

    expect(new Set(results).size).toBe(20);

    const sorted = results.sort();

    expect(sorted[0]).toBe('SF-000001');
    expect(sorted[19]).toBe('SF-000020');
  });

  it('creates only one counter during simultaneous first requests', async () => {
    const organization = await createTestOrganization(
      'Initial Race Test',
      'initial-race-test',
    );

    const results = await Promise.all(
      Array.from(
        { length: 10 },
        () => generateTicketNumber(organization._id),
      ),
    );

    expect(new Set(results).size).toBe(10);

    const counterCount = await TicketCounter.countDocuments({
      organizationId: organization._id,
    });

    expect(counterCount).toBe(1);
  });
});
