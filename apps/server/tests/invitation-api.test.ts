
import {
  afterAll,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
} from 'vitest';

import request from 'supertest';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';

import { createApp } from '../src/app.js';
import { connectDatabase, disconnectDatabase } from '../src/config/database.js';
import { env } from '../src/config/env.js';

import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Invitation } from '../src/models/Invitation.js';

// Mock email delivery. No real Resend requests are made.
vi.mock('../src/services/email.service.js', () => ({
  sendInvitationEmail: vi.fn().mockResolvedValue({
    id: 'test-resend-email-id',
  }),
}));

import { sendInvitationEmail } from '../src/services/email.service.js';

const app = createApp();

const password = 'SupportFlow@123';

describe('Invitation API', () => {
  let organizationId: string;
  let adminToken: string;
  let employeeToken: string;
  let agentToken: string;

  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error(
        'Safety check failed: tests are not connected to supportflow_test',
      );
    }

    await User.init();
    await Organization.init();
    await Invitation.init();
  });

  beforeEach(async () => {
    await Invitation.deleteMany({});
    await User.deleteMany({});
    await Organization.deleteMany({});

    vi.clearAllMocks();

    // Create an organization and its Admin.
    const adminId = new mongoose.Types.ObjectId();
    const orgId = new mongoose.Types.ObjectId();
    const passwordHash = await bcrypt.hash(password, 10);

    const organization = await Organization.create({
      _id: orgId,
      name: 'Invitation API Test Company',
      slug: 'invitation-api-test-company',
      ownerId: adminId,
      status: 'active',
      settings: {
        timezone: 'Asia/Kolkata',
      },
    });

    const admin = await User.create({
      _id: adminId,
      name: 'API Test Admin',
      email: 'admin@invitation-api.test',
      passwordHash,
      organizationId: orgId,
      role: 'admin',
      isActive: true,
    });

    // Create an Employee and an Agent in the same organization.
    const employee = await User.create({
      name: 'API Test Employee',
      email: 'employee@invitation-api.test',
      passwordHash,
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    const agent = await User.create({
      name: 'API Test Agent',
      email: 'agent@invitation-api.test',
      passwordHash,
      organizationId: organization._id,
      role: 'agent',
      isActive: true,
    });

    organizationId = organization._id.toString();

    // Generate valid authentication tokens for each role.
    adminToken = jwt.sign(
      { sub: admin._id.toString(), organizationId },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    employeeToken = jwt.sign(
      { sub: employee._id.toString(), organizationId },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );

    agentToken = jwt.sign(
      { sub: agent._id.toString(), organizationId },
      env.JWT_SECRET,
      { expiresIn: '15m' },
    );
  });


  async function createInvitationAndGetToken(
  email: string,
  role: 'employee' | 'agent' = 'employee',
): Promise<string> {
  const response = await request(app)
    .post('/api/invitations')
    .set('Authorization', `Bearer ${adminToken}`)
    .send({ email, role });

  expect(response.status).toBe(201);

  const emailCall = vi.mocked(sendInvitationEmail).mock.calls[0];

  expect(emailCall).toBeDefined();

  return emailCall![0].token;
}



  it('allows an invited user to accept an invitation without authentication', async () => {
    const email = 'newemployee@example.com';
    const token = await createInvitationAndGetToken(email, 'employee');

    const response = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'New Employee',
        password: 'Employee@123',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.user.email).toBe(email);
    expect(response.body.data.user.name).toBe('New Employee');
    expect(response.body.data.user.organizationId).toBe(organizationId);
    expect(response.body.data.user.role).toBe('employee');

    const user = await User.findOne({ email }).select('+passwordHash');

    expect(user).not.toBeNull();
    expect(user!.passwordHash).not.toBe('Employee@123');
    expect(await bcrypt.compare('Employee@123', user!.passwordHash)).toBe(true);

    const invitation = await Invitation.findOne({
      organizationId,
      email,
    });

    expect(invitation!.status).toBe('accepted');
    expect(invitation!.acceptedAt).toBeInstanceOf(Date);
  });

  it('assigns the invited Agent role instead of accepting a client-supplied role', async () => {
    const email = 'newagent@example.com';
    const token = await createInvitationAndGetToken(email, 'agent');

    const response = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'New Agent',
        password: 'Agent@12345',
      });

    expect(response.status).toBe(201);
    expect(response.body.data.user.role).toBe('agent');
    expect(response.body.data.user.email).toBe(email);
  });

  it('rejects an invalid invitation token', async () => {
    const response = await request(app)
      .post('/api/invitations/accept')
      .send({
        token: 'a'.repeat(64),
        name: 'New Employee',
        password: 'Employee@123',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
  });

  it('rejects an expired invitation', async () => {
    const email = 'expired@example.com';
    const token = await createInvitationAndGetToken(email);

    await Invitation.updateOne(
      { organizationId, email },
      { $set: { expiresAt: new Date(Date.now() - 60_000) } },
    );

    const response = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'Expired Employee',
        password: 'Employee@123',
      });

    expect(response.status).toBe(400);
    expect(response.body.success).toBe(false);
    expect(await User.findOne({ email })).toBeNull();
  });

  it('rejects reuse of an already accepted invitation', async () => {
    const email = 'singleuse@example.com';
    const token = await createInvitationAndGetToken(email);

    const firstResponse = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'Single Use Employee',
        password: 'Employee@123',
      });

    expect(firstResponse.status).toBe(201);

    const secondResponse = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'Another Employee',
        password: 'Employee@123',
      });

    expect(secondResponse.status).toBe(400);
    expect(await User.countDocuments({ email })).toBe(1);
  });

  it('rejects attempts to override the invited email or role', async () => {
    const invitedEmail = 'invited@example.com';
    const token = await createInvitationAndGetToken(invitedEmail);

    const response = await request(app)
      .post('/api/invitations/accept')
      .send({
        token,
        name: 'New Employee',
        password: 'Employee@123',
        email: 'attacker@example.com',
        role: 'admin',
      });

    expect(response.status).toBe(400);
    expect(await User.findOne({ email: invitedEmail })).toBeNull();
    expect(await User.findOne({ email: 'attacker@example.com' })).toBeNull();
  });

  it('allows an admin to revoke a pending invitation', async () => {
  const token = await createInvitationAndGetToken(
    'revoke@example.com',
  );

  const invitation = await Invitation.findOne({
    email: 'revoke@example.com',
    organizationId,
  });

  expect(invitation).not.toBeNull();

  const response = await request(app)
    .delete(`/api/invitations/${invitation!._id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  expect(response.status).toBe(200);
  expect(response.body.success).toBe(true);

  const updatedInvitation = await Invitation.findById(
    invitation!._id,
  );

  expect(updatedInvitation?.status).toBe('revoked');
  expect(updatedInvitation?.revokedAt).toBeInstanceOf(Date);

  const acceptanceResponse = await request(app)
    .post('/api/invitations/accept')
    .send({
      token,
      name: 'Revoked User',
      password,
    });

  expect(acceptanceResponse.status).toBe(400);
});

it('does not allow an employee to revoke an invitation', async () => {
  await createInvitationAndGetToken(
    'employee-revoke@example.com',
  );

  const invitation = await Invitation.findOne({
    email: 'employee-revoke@example.com',
    organizationId,
  });

  expect(invitation).not.toBeNull();

  const response = await request(app)
    .delete(`/api/invitations/${invitation!._id}`)
    .set('Authorization', `Bearer ${employeeToken}`);

  expect(response.status).toBe(403);

  const unchangedInvitation = await Invitation.findById(
    invitation!._id,
  );

  expect(unchangedInvitation?.status).toBe('pending');
});


it('does not allow an admin to revoke another organization invitation', async () => {
  // Create a separate organization and its Admin.
  const secondOrganizationId = new mongoose.Types.ObjectId();
  const secondAdminId = new mongoose.Types.ObjectId();

  const secondOrganization = await Organization.create({
    _id: secondOrganizationId,
    name: 'Another SupportFlow Organization',
    slug: 'another-supportflow-org',
    ownerId: secondAdminId,
    status: 'active',
    settings: {
      timezone: 'Asia/Kolkata',
    },
  });

  const secondAdmin = await User.create({
    _id: secondAdminId,
    name: 'Second Organization Admin',
    email: 'second-admin@supportflow.local',
    passwordHash: await bcrypt.hash(password, 12),
    organizationId: secondOrganization._id,
    role: 'admin',
    isActive: true,
  });

  const secondAdminToken = jwt.sign(
    {
      sub: secondAdmin._id.toString(),
      organizationId: secondOrganization._id.toString(),
    },
    env.JWT_SECRET,
    { algorithm: 'HS256', expiresIn: '1h' },
  );

  // Create an invitation belonging to the second organization.
  const createResponse = await request(app)
    .post('/api/invitations')
    .set('Authorization', `Bearer ${secondAdminToken}`)
    .send({
      email: 'other-org-employee@example.com',
      role: 'employee',
    });

  expect(createResponse.status).toBe(201);

  const invitation = await Invitation.findOne({
    organizationId: secondOrganization._id,
    email: 'other-org-employee@example.com',
  });

  expect(invitation).not.toBeNull();

  // Try to revoke it using the first organization's Admin.
  const revokeResponse = await request(app)
    .delete(`/api/invitations/${invitation!._id}`)
    .set('Authorization', `Bearer ${adminToken}`);

  expect(revokeResponse.status).toBe(404);

  // Confirm the invitation remains unchanged.
  const unchangedInvitation = await Invitation.findById(
    invitation!._id,
  );

  expect(unchangedInvitation?.status).toBe('pending');
});


  afterAll(async () => {
    await disconnectDatabase();
  });

  it('rejects requests without authentication', async () => {
    const response = await request(app)
      .post('/api/invitations')
      .send({
        email: 'newemployee@example.com',
        role: 'employee',
      });

    expect(response.status).toBe(401);
    expect(sendInvitationEmail).not.toHaveBeenCalled();
  });

  it('rejects Employee users', async () => {
    const response = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${employeeToken}`)
      .send({
        email: 'newemployee@example.com',
        role: 'employee',
      });

    expect(response.status).toBe(403);
    expect(sendInvitationEmail).not.toHaveBeenCalled();
  });

  it('rejects Agent users', async () => {
    const response = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${agentToken}`)
      .send({
        email: 'newemployee@example.com',
        role: 'employee',
      });

    expect(response.status).toBe(403);
    expect(sendInvitationEmail).not.toHaveBeenCalled();
  });

  it('allows an Admin to send an invitation', async () => {
    const response = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'newemployee@example.com',
        role: 'employee',
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.data.email).toBe('newemployee@example.com');
    expect(response.body.data.role).toBe('employee');

    // The raw invitation token must never be exposed.
    expect(response.body.data.token).toBeUndefined();

    expect(sendInvitationEmail).toHaveBeenCalledTimes(1);

    const invitation = await Invitation.findOne({
    organizationId,
    email: 'newemployee@example.com',
    }).select('+tokenHash');

    expect(invitation).not.toBeNull();
    expect(invitation!.tokenHash).toBeDefined();
  });

  it('rejects client-supplied organizationId and invitedBy', async () => {
    const response = await request(app)
      .post('/api/invitations')
      .set('Authorization', `Bearer ${adminToken}`)
      .send({
        email: 'newemployee@example.com',
        role: 'employee',
        organizationId: new mongoose.Types.ObjectId().toString(),
        invitedBy: new mongoose.Types.ObjectId().toString(),
      });

    expect(response.status).toBe(400);
    expect(sendInvitationEmail).not.toHaveBeenCalled();

    const invitation = await Invitation.findOne({
      organizationId,
      email: 'newemployee@example.com',
    }).select('+tokenHash');

    expect(invitation).toBeNull();
  });
});
