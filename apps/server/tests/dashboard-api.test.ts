
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';
import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { createApp } from '../src/app.js';
import {
  connectDatabase,
  disconnectDatabase,
} from '../src/config/database.js';
import { env } from '../src/config/env.js';

import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Ticket } from '../src/models/Ticket.js';

const app = createApp();

describe('Dashboard API', () => {
  let organizationId: string;
  let organizationBId: string;

  let adminToken: string;
  let employeeToken: string;
  let agentToken: string;
  let employeeBToken: string;

  let adminId: string;
  let employeeId: string;
  let agentId: string;
  let employeeBId: string;

  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error(
        'Safety check failed: tests are not connected to supportflow_test',
      );
    }

    await User.init();
    await Organization.init();
    await Ticket.init();
  });

  beforeEach(async () => {
    await Ticket.deleteMany({});
    await User.deleteMany({});
    await Organization.deleteMany({});

    const passwordHash = await bcrypt.hash('SupportFlow@123', 10);

    const adminObjectId = new mongoose.Types.ObjectId();
    const orgId = new mongoose.Types.ObjectId();

    const organization = await Organization.create({
      _id: orgId,
      name: 'Dashboard Test Company',
      slug: 'dashboard-test-company',
      ownerId: adminObjectId,
      status: 'active',
      settings: { timezone: 'Asia/Kolkata' },
    });

    const admin = await User.create({
      _id: adminObjectId,
      name: 'Dashboard Admin',
      email: 'admin@dashboard.test',
      passwordHash,
      organizationId: organization._id,
      role: 'admin',
      isActive: true,
    });

    const employee = await User.create({
      name: 'Dashboard Employee',
      email: 'employee@dashboard.test',
      passwordHash,
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    const agent = await User.create({
      name: 'Dashboard Agent',
      email: 'agent@dashboard.test',
      passwordHash,
      organizationId: organization._id,
      role: 'agent',
      isActive: true,
    });

    const employeeB = await User.create({
      name: 'Second Dashboard Employee',
      email: 'employee2@dashboard.test',
      passwordHash,
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    const organizationB = await Organization.create({
      name: 'Dashboard Organization B',
      slug: 'dashboard-organization-b',
      ownerId: new mongoose.Types.ObjectId(),
      status: 'active',
      settings: { timezone: 'Asia/Kolkata' },
    });

    organizationId = organization._id.toString();
    organizationBId = organizationB._id.toString();

    adminId = admin._id.toString();
    employeeId = employee._id.toString();
    agentId = agent._id.toString();
    employeeBId = employeeB._id.toString();

    const createToken = (userId: string, orgId: string) =>
      jwt.sign(
        { sub: userId, organizationId: orgId },
        env.JWT_SECRET,
        { expiresIn: '15m' },
      );

    adminToken = createToken(adminId, organizationId);
    employeeToken = createToken(employeeId, organizationId);
    agentToken = createToken(agentId, organizationId);
    employeeBToken = createToken(employeeBId, organizationId);

    await Ticket.create([
      {
        ticketNumber: 'SF-000101',
        organizationId: organization._id,
        title: 'Employee laptop issue',
        description: 'Laptop is not starting after an update.',
        category: 'hardware',
        priority: 'urgent',
        status: 'open',
        createdBy: employee._id,
        assignedTo: agent._id,
      },
      {
        ticketNumber: 'SF-000102',
        organizationId: organization._id,
        title: 'Employee software issue',
        description: 'Software application is not opening.',
        category: 'software',
        priority: 'medium',
        status: 'in_progress',
        createdBy: employeeB._id,
        assignedTo: null,
      },
      {
        ticketNumber: 'SF-000103',
        organizationId: organization._id,
        title: 'Agent network issue',
        description: 'Network connection is unstable.',
        category: 'network',
        priority: 'high',
        status: 'resolved',
        createdBy: agent._id,
        assignedTo: agent._id,
      },
      {
        ticketNumber: 'SF-000104',
        organizationId: organizationB._id,
        title: 'Other organization ticket',
        description: 'This ticket belongs to another organization.',
        category: 'email',
        priority: 'low',
        status: 'closed',
        createdBy: new mongoose.Types.ObjectId(),
        assignedTo: null,
      },
    ]);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('rejects dashboard access without authentication', async () => {
    const response = await request(app)
      .get('/api/dashboard/summary');

    expect(response.status).toBe(401);
  });

  it('returns organization-wide metrics for Admin', async () => {
    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);

    const data = response.body.data;

    expect(data.totals.total).toBe(3);
    expect(data.totals.unassigned).toBe(1);
    expect(data.totals.createdLast7Days).toBe(3);

    expect(data.byStatus).toHaveLength(3);
    expect(data.byPriority).toHaveLength(3);
    expect(data.byCategory).toHaveLength(3);
  });

  it('returns only assigned tickets for Agent', async () => {
    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${agentToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totals.total).toBe(2);
    expect(response.body.data.totals.unassigned).toBe(0);
  });

  it('returns only created tickets for Employee', async () => {
    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${employeeToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totals.total).toBe(1);
    expect(response.body.data.totals.unassigned).toBe(0);
  });

  it('does not include another organization tickets', async () => {
    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${employeeBToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totals.total).toBe(1);
  });

  it('returns zero metrics when no tickets are available', async () => {
    await Ticket.deleteMany({ organizationId });

    const response = await request(app)
      .get('/api/dashboard/summary')
      .set('Authorization', `Bearer ${adminToken}`);

    expect(response.status).toBe(200);
    expect(response.body.data.totals).toEqual({
      total: 0,
      unassigned: 0,
      createdLast7Days: 0,
    });
    expect(response.body.data.byStatus).toEqual([]);
    expect(response.body.data.byPriority).toEqual([]);
    expect(response.body.data.byCategory).toEqual([]);
  });
});
