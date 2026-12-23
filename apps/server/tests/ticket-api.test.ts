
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
import { TicketCounter } from '../src/models/TicketCounter.js';
import { TicketActivity } from '../src/models/TicketActivity.js';
import { TicketComment } from '../src/models/TicketComment.js';

const app = createApp();
const password = 'SupportFlow@123';

const validTicketInput = {
  title: 'Laptop is not working',
  description: 'My laptop is not starting after the latest update.',
  category: 'hardware',
  priority: 'high',
};


async function createStoredTicket(options: {
  organizationId: string;
  createdBy: string;
  assignedTo?: string | null;
  ticketNumber: string;
  title?: string;
  status?:
    | 'open'
    | 'in_progress'
    | 'waiting_for_requester'
    | 'resolved'
    | 'closed';
}) {
  return Ticket.create({
    ticketNumber: options.ticketNumber,
    organizationId: new mongoose.Types.ObjectId(options.organizationId),
    title: options.title ?? 'Stored test ticket',
    description: 'This is a stored ticket for API integration testing.',
    category: 'hardware',
    priority: 'medium',
    status: options.status ?? 'open',
    createdBy: new mongoose.Types.ObjectId(options.createdBy),
    assignedTo: options.assignedTo
      ? new mongoose.Types.ObjectId(options.assignedTo)
      : null,
    resolvedAt: options.status === 'resolved' ? new Date() : null,
    closedAt: options.status === 'closed' ? new Date() : null,
  });
}


describe('Ticket API', () => {
  let organizationId: string;
  let adminToken: string;
  let employeeToken: string;
  let agentToken: string;
  let organizationBId: string;
  let employeeId: string;
  let employeeBToken: string;
  let agentBToken: string;
  let agentId: string;
  let employeeBId: string;
  let organizationBEmployeeId: string;
  let adminId: string;
let agentBId: string;
let organizationBAgentId: string;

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
    await TicketCounter.init();
    await TicketComment.init();
    await TicketActivity.init();
  });

  beforeEach(async () => {
    await Ticket.deleteMany({});
    await TicketCounter.deleteMany({});
    await User.deleteMany({});
    await Organization.deleteMany({});
    await TicketComment.deleteMany({});
    await TicketActivity.deleteMany({});

    const passwordHash = await bcrypt.hash(password, 10);

    const adminObjectId = new mongoose.Types.ObjectId();
    const orgId = new mongoose.Types.ObjectId();

    const organization = await Organization.create({
      _id: orgId,
      name: 'Ticket API Test Company',
      slug: 'ticket-api-test-company',
      ownerId: adminObjectId,
      status: 'active',
      settings: {
        timezone: 'Asia/Kolkata',
      },
    });

    const admin = await User.create({
      _id: adminObjectId,
      name: 'API Test Admin',
      email: 'admin@ticket-api.test',
      passwordHash,
      organizationId: organization._id,
      role: 'admin',
      isActive: true,
    });

    const employee = await User.create({
      name: 'API Test Employee',
      email: 'employee@ticket-api.test',
      passwordHash,
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    const agent = await User.create({
      name: 'API Test Agent',
      email: 'agent@ticket-api.test',
      passwordHash,
      organizationId: organization._id,
      role: 'agent',
      isActive: true,
    });

    const employeeB = await User.create({
  name: 'Second API Test Employee',
  email: 'employee2@ticket-api.test',
  passwordHash,
  organizationId: organization._id,
  role: 'employee',
  isActive: true,
});

const agentB = await User.create({
  name: 'Second API Test Agent',
  email: 'agent2@ticket-api.test',
  passwordHash,
  organizationId: organization._id,
  role: 'agent',
  isActive: true,
});

    const organizationB = await Organization.create({
      name: 'Another Organization',
      slug: 'another-ticket-organization',
      ownerId: new mongoose.Types.ObjectId(),
      status: 'active',
      settings: {
        timezone: 'Asia/Kolkata',
      },
    });

    const organizationBEmployee = await User.create({
  name: 'Organization B Employee',
  email: 'employee@organization-b.test',
  passwordHash,
  organizationId: organizationB._id,
  role: 'employee',
  isActive: true,
});

const organizationBAgent = await User.create({
  name: 'Organization B Agent',
  email: 'agent@organization-b.test',
  passwordHash,
  organizationId: organizationB._id,
  role: 'agent',
  isActive: true,
});
    organizationId = organization._id.toString();
    organizationBId = organizationB._id.toString();
    employeeId = employee._id.toString();
    agentId = agent._id.toString();
employeeBId = employeeB._id.toString();
organizationBEmployeeId = organizationBEmployee._id.toString();
adminId = admin._id.toString();
agentBId = agentB._id.toString();
organizationBAgentId = organizationBAgent._id.toString();
    adminToken = jwt.sign(
      {
        sub: admin._id.toString(),
        organizationId,
      },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    employeeToken = jwt.sign(
      {
        sub: employeeId,
        organizationId,
      },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    agentToken = jwt.sign(
      {
        sub: agent._id.toString(),
        organizationId,
      },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    employeeBToken = jwt.sign(
  {
    sub: employeeBId,
    organizationId,
  },
  env.JWT_SECRET,
  { expiresIn: '15m' },
);

agentBToken = jwt.sign(
  {
    sub: agentB._id.toString(),
    organizationId,
  },
  env.JWT_SECRET,
  { expiresIn: '15m' },
);
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('rejects ticket creation without authentication', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .send(validTicketInput);

    expect(response.status).toBe(401);
  });

  it('rejects an invalid authentication token', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', 'Bearer invalid-token')
      .send(validTicketInput);

    expect(response.status).toBe(401);
  });

  it('allows an Employee to create an unassigned ticket', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(validTicketInput);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.ticket.ticketNumber).toBe('SF-000001');
    expect(response.body.data.ticket.status).toBe('open');
    expect(response.body.data.ticket.assignedTo).toBeNull();

    const ticket = await Ticket.findOne({
      organizationId,
      ticketNumber: 'SF-000001',
    });

    expect(ticket).not.toBeNull();
    expect(ticket!.createdBy.toString()).toBe(employeeId);
    expect(ticket!.assignedTo).toBeNull();
  });

  it('allows an Agent to create a ticket assigned to themselves', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${agentToken}`)
      .send(validTicketInput);

    expect(response.status).toBe(201);

    const ticket = await Ticket.findOne({
      organizationId,
      ticketNumber: 'SF-000001',
    });

    expect(ticket).not.toBeNull();
    expect(ticket!.createdBy.toString()).toBe(
      ticket!.assignedTo?.toString(),
    );
  });

  it('allows an Admin to create an unassigned ticket', async () => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${adminToken}`)
      .send(validTicketInput);

    expect(response.status).toBe(201);
    expect(response.body.data.ticket.assignedTo).toBeNull();
  });

  it.each([
    'organizationId',
    'createdBy',
    'assignedTo',
  ])('rejects client-supplied %s', async (field) => {
    const payload = {
      ...validTicketInput,
      [field]: new mongoose.Types.ObjectId().toString(),
    };

    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send(payload);

    expect(response.status).toBe(400);
    expect(await Ticket.countDocuments({})).toBe(0);
  });

  it.each([
    {
      title: 'Bug',
    },
    {
      category: 'unknown',
    },
    {
      priority: 'critical',
    },
    {
      description: 'Short',
    },
  ])('rejects invalid ticket input: %o', async (invalidFields) => {
    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        ...validTicketInput,
        ...invalidFields,
      });

    expect(response.status).toBe(400);
    expect(await Ticket.countDocuments({})).toBe(0);
  });

  it('rejects a token whose organization does not match the user', async () => {
    const mismatchedToken = jwt.sign(
      {
        sub: employeeId,
        organizationId: organizationBId,
      },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    const response = await request(app)
      .post('/api/tickets')
      .set('Authorization', `Bearer ${mismatchedToken}`)
      .send(validTicketInput);

    expect(response.status).toBe(401);
    expect(await Ticket.countDocuments({})).toBe(0);
  });

  it('rejects ticket detail requests without authentication', async () => {
  const response = await request(app)
    .get(`/api/tickets/${new mongoose.Types.ObjectId()}`);

  expect(response.status).toBe(401);
});

it('rejects invalid ticket IDs', async () => {
  const response = await request(app)
    .get('/api/tickets/invalid-ticket-id')
    .set('Authorization', `Bearer ${employeeToken}`);

  expect(response.status).toBe(400);
});

it('allows Employees to retrieve their own tickets only', async () => {
  const ownTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-900001',
  });

  const otherTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeBId,
    ticketNumber: 'SF-900002',
  });

  const ownResponse = await request(app)
    .get(`/api/tickets/${ownTicket._id}`)
    .set('Authorization', `Bearer ${employeeToken}`);

  expect(ownResponse.status).toBe(200);
  expect(ownResponse.body.data.ticket.id).toBe(
    ownTicket._id.toString(),
  );

  const otherResponse = await request(app)
    .get(`/api/tickets/${otherTicket._id}`)
    .set('Authorization', `Bearer ${employeeToken}`);

  expect(otherResponse.status).toBe(404);
});

it('allows Agents to retrieve assigned tickets only', async () => {
  const assignedTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentId,
    ticketNumber: 'SF-900003',
  });

  const otherAgentTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: new mongoose.Types.ObjectId().toString(),
    ticketNumber: 'SF-900004',
  });

  const unassignedTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-900005',
  });

  const assignedResponse = await request(app)
    .get(`/api/tickets/${assignedTicket._id}`)
    .set('Authorization', `Bearer ${agentToken}`);

  expect(assignedResponse.status).toBe(200);
  expect(assignedResponse.body.data.ticket.id).toBe(
    assignedTicket._id.toString(),
  );

  const otherAgentResponse = await request(app)
    .get(`/api/tickets/${otherAgentTicket._id}`)
    .set('Authorization', `Bearer ${agentToken}`);

  expect(otherAgentResponse.status).toBe(404);

  const unassignedResponse = await request(app)
    .get(`/api/tickets/${unassignedTicket._id}`)
    .set('Authorization', `Bearer ${agentToken}`);

  expect(unassignedResponse.status).toBe(404);
});

it('allows Admins to retrieve any ticket in their organization', async () => {
  const employeeTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-900006',
  });

  const agentTicket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentId,
    ticketNumber: 'SF-900007',
  });

  const employeeResponse = await request(app)
    .get(`/api/tickets/${employeeTicket._id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  expect(employeeResponse.status).toBe(200);

  const agentResponse = await request(app)
    .get(`/api/tickets/${agentTicket._id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  expect(agentResponse.status).toBe(200);
});

it('prevents access to tickets belonging to another organization', async () => {
  const foreignTicket = await createStoredTicket({
    organizationId: organizationBId,
    createdBy: organizationBEmployeeId,
    ticketNumber: 'SF-900008',
  });

  const response = await request(app)
    .get(`/api/tickets/${foreignTicket._id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  expect(response.status).toBe(404);
});

it('allows an Admin to assign an unassigned ticket to an active Agent', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-910001',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);
  expect(response.body.data.ticket.assignedTo).toBe(agentId);

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.assignedTo?.toString()).toBe(agentId);
});

it('allows an Admin to reassign a ticket to another active Agent', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentId,
    ticketNumber: 'SF-910002',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: agentBId });

  expect(response.status).toBe(200);
  expect(response.body.data.ticket.assignedTo).toBe(agentBId);

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.assignedTo?.toString()).toBe(agentBId);
});

it('allows an Admin to unassign a ticket', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentId,
    ticketNumber: 'SF-910003',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: null });

  expect(response.status).toBe(200);
  expect(response.body.data.ticket.assignedTo).toBeNull();

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.assignedTo).toBeNull();
});


it('rejects assignment requests without authentication', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920001',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(401);
});

it.each([
  ['Employee', () => employeeToken],
  ['Agent', () => agentToken],
])('%s cannot assign or reassign tickets', async (_role, getToken) => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920002',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${getToken()}`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(403);

  const unchangedTicket = await Ticket.findById(ticket._id);
  expect(unchangedTicket!.assignedTo).toBeNull();
});

it('rejects assignment to an inactive Agent', async () => {
  const inactiveAgent = await User.create({
    name: 'Inactive Agent',
    email: 'inactive-agent@ticket-api.test',
    passwordHash: await bcrypt.hash(password, 10),
    organizationId,
    role: 'agent',
    isActive: false,
  });

  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920003',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: inactiveAgent._id.toString() });

  expect(response.status).toBe(400);
});

it.each([
  ['Employee', () => employeeId],
  ['Admin', () => adminId],
])('rejects assignment to a user with the %s role', async (_role, getUserId) => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920004',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: getUserId() });

  expect(response.status).toBe(400);
});

it('rejects assignment to an Agent from another organization', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920005',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: organizationBAgentId });

  expect(response.status).toBe(400);
});

it('rejects malformed Agent IDs', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920006',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: 'invalid-agent-id' });

  expect(response.status).toBe(400);
});

it('rejects assignment to a nonexistent ticket', async () => {
  const response = await request(app)
    .patch(`/api/tickets/${new mongoose.Types.ObjectId()}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(404);
});

it('rejects malformed ticket IDs for assignment', async () => {
  const response = await request(app)
    .patch('/api/tickets/invalid-ticket-id/assignment')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(400);
});

it('prevents Admins from assigning tickets belonging to another organization', async () => {
  const foreignTicket = await createStoredTicket({
    organizationId: organizationBId,
    createdBy: organizationBEmployeeId,
    ticketNumber: 'SF-920007',
  });

  const response = await request(app)
    .patch(`/api/tickets/${foreignTicket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: agentId });

  expect(response.status).toBe(404);

  const unchangedTicket = await Ticket.findById(foreignTicket._id);
  expect(unchangedTicket!.assignedTo).toBeNull();
});

it('rejects assignment requests with a missing assignedTo field', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920008',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({});

  expect(response.status).toBe(400);
});

it('rejects assignment requests containing unexpected fields', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920009',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      assignedTo: agentId,
      organizationId,
    });

  expect(response.status).toBe(400);
});

it('rejects non-string assignedTo values other than null', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-920010',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/assignment`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ assignedTo: 12345 });

  expect(response.status).toBe(400);
});


it.each([
  ['open', 'in_progress'],
  ['in_progress', 'waiting_for_requester'],
  ['in_progress', 'resolved'],
  ['waiting_for_requester', 'in_progress'],
  ['waiting_for_requester', 'resolved'],
  ['resolved', 'closed'],
  ['resolved', 'in_progress'],
] as const)(
  'allows an Admin to transition a ticket from %s to %s',
  async (currentStatus, nextStatus) => {
    const ticket = await createStoredTicket({
      organizationId,
      createdBy: employeeId,
      ticketNumber: 'SF-930001',
      status: currentStatus,
    });

    const response = await request(app)
      .patch(`/api/tickets/${ticket._id}/status`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({ status: nextStatus });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.ticket.status).toBe(nextStatus);

    const updatedTicket = await Ticket.findById(ticket._id);
    expect(updatedTicket!.status).toBe(nextStatus);
  },
);

it('allows an assigned Agent to update ticket status', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentId,
    ticketNumber: 'SF-930002',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${agentToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(200);
  expect(response.body.data.ticket.status).toBe('in_progress');
});

it('rejects status updates by an Agent who is not assigned to the ticket', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    assignedTo: agentBId,
    ticketNumber: 'SF-930003',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${agentToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(404);

  const unchangedTicket = await Ticket.findById(ticket._id);
  expect(unchangedTicket!.status).toBe('open');
});

it('rejects status updates by an Employee', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930004',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${employeeToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(403);

  const unchangedTicket = await Ticket.findById(ticket._id);
  expect(unchangedTicket!.status).toBe('open');
});

it('rejects status updates without authentication', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930005',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(401);
});

it('rejects an invalid status transition', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930006',
    status: 'open',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'resolved' });

  expect(response.status).toBe(400);

  const unchangedTicket = await Ticket.findById(ticket._id);
  expect(unchangedTicket!.status).toBe('open');
});

it('sets resolvedAt when a ticket is resolved', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930007',
    status: 'in_progress',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'resolved' });

  expect(response.status).toBe(200);

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.resolvedAt).toBeInstanceOf(Date);
  expect(updatedTicket!.closedAt).toBeNull();
});

it('clears resolvedAt when a resolved ticket is reopened', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930008',
    status: 'resolved',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(200);

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.status).toBe('in_progress');
  expect(updatedTicket!.resolvedAt).toBeNull();
});

it('sets closedAt when a ticket is closed', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930009',
    status: 'resolved',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'closed' });

  expect(response.status).toBe(200);

  const updatedTicket = await Ticket.findById(ticket._id);
  expect(updatedTicket!.closedAt).toBeInstanceOf(Date);
  expect(updatedTicket!.status).toBe('closed');
});

it('does not allow a Closed ticket to be reopened', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930010',
    status: 'closed',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(400);

  const unchangedTicket = await Ticket.findById(ticket._id);
  expect(unchangedTicket!.status).toBe('closed');
});

it('prevents status updates to tickets in another organization', async () => {
  const foreignTicket = await createStoredTicket({
    organizationId: organizationBId,
    createdBy: organizationBEmployeeId,
    ticketNumber: 'SF-930011',
  });

  const response = await request(app)
    .patch(`/api/tickets/${foreignTicket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(404);

  const unchangedTicket = await Ticket.findById(foreignTicket._id);
  expect(unchangedTicket!.status).toBe('open');
});

it('rejects status updates for a nonexistent ticket', async () => {
  const response = await request(app)
    .patch(`/api/tickets/${new mongoose.Types.ObjectId()}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(404);
});

it('rejects malformed ticket IDs for status updates', async () => {
  const response = await request(app)
    .patch('/api/tickets/invalid-ticket-id/status')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'in_progress' });

  expect(response.status).toBe(400);
});

it('rejects status update requests with a missing status', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930012',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({});

  expect(response.status).toBe(400);
});

it('rejects invalid status values', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930013',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ status: 'pending' });

  expect(response.status).toBe(400);
});

it('rejects status update requests containing unexpected fields', async () => {
  const ticket = await createStoredTicket({
    organizationId,
    createdBy: employeeId,
    ticketNumber: 'SF-930014',
  });

  const response = await request(app)
    .patch(`/api/tickets/${ticket._id}/status`)
    .set('Authorization', `Bearer ${adminToken}`)
    .send({
      status: 'in_progress',
      organizationId,
    });

  expect(response.status).toBe(400);
});

});
