
import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import request from 'supertest';
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { createApp } from '../src/app.js';
import {
  connectDatabase,
  disconnectDatabase,
} from '../src/config/database.js';

import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';

const app = createApp();

const testOrganization = {
  organizationName: 'SupportFlow Test Company',
  name: 'Test Admin',
  email: 'admin@supportflow.local',
  password: 'SupportFlow@123',
};

describe('Authentication API', () => {
  beforeAll(async () => {
    await connectDatabase();

    if (mongoose.connection.name !== 'supportflow_test') {
      throw new Error(
        'Safety check failed: tests are not connected to supportflow_test',
      );
    }

    // Ensure database indexes are ready before running tests.
    await User.init();
    await Organization.init();
  });

  beforeEach(async () => {
    await User.deleteMany({});
    await Organization.deleteMany({});
  });

  afterAll(async () => {
    await disconnectDatabase();
  });

  it('registers a new organization and its first admin', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);

    expect(response.body.data.token).toBeDefined();

    expect(response.body.data.user.email).toBe(
      testOrganization.email,
    );

    expect(response.body.data.user.role).toBe('admin');

    expect(response.body.data.user.organizationId).toBeDefined();

    expect(response.body.data.organization.name).toBe(
      testOrganization.organizationName,
    );

    expect(response.body.data.organization.slug).toBeDefined();
  });

  it('creates the correct organization and admin relationship', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const user = await User.findOne({
      email: testOrganization.email,
    });

    expect(user).not.toBeNull();
    expect(user!.role).toBe('admin');
    expect(user!.organizationId).toBeDefined();

    const organization = await Organization.findById(
      user!.organizationId,
    );

    expect(organization).not.toBeNull();

    expect(organization!.ownerId.toString()).toBe(
      user!._id.toString(),
    );
  });

  it('stores a hashed password instead of plain text', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const storedUser = await User.findOne({
      email: testOrganization.email,
    }).select('+passwordHash');

    expect(storedUser).not.toBeNull();

    expect(storedUser!.passwordHash).not.toBe(
      testOrganization.password,
    );

    const passwordMatches = await bcrypt.compare(
      testOrganization.password,
      storedUser!.passwordHash,
    );

    expect(passwordMatches).toBe(true);
  });

  it('rejects registration when the organization slug already exists', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const response = await request(app)
      .post('/api/auth/register')
      .send({
        ...testOrganization,
        name: 'Another Admin',
        email: 'another-admin@supportflow.local',
      });

    expect(response.status).toBe(409);
  });

  it('rejects attempts to assign a role during organization registration', async () => {
    const response = await request(app)
      .post('/api/auth/register')
      .send({
        ...testOrganization,
        role: 'super-admin',
      });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');

    const user = await User.findOne({
      email: testOrganization.email,
    });

    expect(user).toBeNull();
  });

  it('logs in an organization admin with correct credentials', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const organizationSlug =
      registration.body.data.organization.slug;

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        organizationSlug,
        email: testOrganization.email,
        password: testOrganization.password,
      });

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.token).toBeDefined();

    expect(response.body.data.user.email).toBe(
      testOrganization.email,
    );

    expect(response.body.data.user.role).toBe('admin');
  });

  it('rejects login with an incorrect password', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        organizationSlug: registration.body.data.organization.slug,
        email: testOrganization.email,
        password: 'WrongPassword123',
      });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_CREDENTIALS');
  });

  it('rejects login with an incorrect organization slug', async () => {
    await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const response = await request(app)
      .post('/api/auth/login')
      .send({
        organizationSlug: 'incorrect-organization',
        email: testOrganization.email,
        password: testOrganization.password,
      });

    expect(response.status).toBe(401);
  });

  it('returns the current user when a valid token is provided', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const token = registration.body.data.token;

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);

    expect(response.body.data.user.email).toBe(
      testOrganization.email,
    );

    expect(response.body.data.user.role).toBe('admin');

    expect(response.body.data.user.organizationId).toBeDefined();

    expect(response.body.data.user.passwordHash).toBeUndefined();
  });

  it('rejects access to the current-user route without a token', async () => {
    const response = await request(app)
      .get('/api/auth/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe(
      'AUTHENTICATION_REQUIRED',
    );
  });

  it('rejects access with an invalid token', async () => {
    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', 'Bearer invalid.token.value');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');

  });


  it('rejects JWTs signed with an unexpected algorithm', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const user = registration.body.data.user;
    const organization = registration.body.data.organization;

    const token = jwt.sign(
      {
        sub: user.id,
        organizationId: organization.id,
      },
      process.env.JWT_SECRET!,
      {
        algorithm: 'HS384',
        expiresIn: '15m',
      },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects JWTs with a malformed subject', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const organizationId = registration.body.data.organization.id;

    const token = jwt.sign(
      {
        sub: 'invalid-user-id',
        organizationId,
      },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects JWTs with a malformed organization ID', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const userId = registration.body.data.user.id;

    const token = jwt.sign(
      {
        sub: userId,
        organizationId: 'invalid-organization-id',
      },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });

  it('rejects JWTs with an organization ID that does not match the user', async () => {
    const registration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const userId = registration.body.data.user.id;
    const incorrectOrganizationId =
      new mongoose.Types.ObjectId().toString();

    const token = jwt.sign(
      {
        sub: userId,
        organizationId: incorrectOrganizationId,
      },
      process.env.JWT_SECRET!,
      { expiresIn: '15m' },
    );

    const response = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('INVALID_TOKEN');
  });


  it('allows the same email address in different organizations', async () => {
    const firstRegistration = await request(app)
      .post('/api/auth/register')
      .send(testOrganization);

    const secondRegistration = await request(app)
      .post('/api/auth/register')
      .send({
        ...testOrganization,
        organizationName: 'Another SupportFlow Company',
      });

    expect(firstRegistration.status).toBe(201);
    expect(secondRegistration.status).toBe(201);

    expect(firstRegistration.body.data.user.email).toBe(
      secondRegistration.body.data.user.email,
    );

    expect(
      firstRegistration.body.data.user.organizationId,
    ).not.toBe(
      secondRegistration.body.data.user.organizationId,
    );

    const users = await User.find({
      email: testOrganization.email,
    });

    expect(users).toHaveLength(2);
  });
});
