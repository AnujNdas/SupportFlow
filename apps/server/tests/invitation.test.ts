
import {
  beforeAll,
  afterAll,
  beforeEach,
  describe,
  expect,
  it,
} from 'vitest';

import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';

import {
  connectDatabase,
  disconnectDatabase,
} from '../src/config/database.js';

import { User } from '../src/models/User.js';
import { Organization } from '../src/models/Organization.js';
import { Invitation } from '../src/models/Invitation.js';

import {
  createInvitation,
  acceptInvitation,
} from '../src/services/invitation.service.js';

const mockSendEmail = async () => ({
  id: 'test-resend-email-id',
});
describe('Invitation Service', () => {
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
  });



async function createTestOrganization() {
  const userId = new mongoose.Types.ObjectId();
  const organizationId = new mongoose.Types.ObjectId();

  const passwordHash = await bcrypt.hash(
    'SupportFlow@123',
    10,
  );

  // Create the organization first using the pre-generated user ID.
  const organization = await Organization.create({
    _id: organizationId,
    name: 'SupportFlow Invitation Test',
    slug: 'supportflow-invitation-test',
    ownerId: userId,
    status: 'active',
    settings: {
      timezone: 'Asia/Kolkata',
    },
  });

  // Create the Admin with the required organizationId.
  const user = await User.create({
    _id: userId,
    name: 'Test Admin',
    email: 'admin@supportflow.local',
    passwordHash,
    organizationId: organization._id,
    role: 'admin',
    isActive: true,
  });

  return { user, organization };
}



  it('creates an invitation and stores only its token hash', async () => {
    const { user, organization } = await createTestOrganization();

    const result = await createInvitation(
      {
      organizationId: organization._id.toString(),
      invitedBy: user._id.toString(),
      email: 'employee@supportflow.local',
      role: 'employee',
    },
    mockSendEmail,
  );

    expect(result.token).toBeDefined();
    expect(result.token).toHaveLength(64);
    expect(result.resent).toBe(false);

    const invitation = await Invitation.findById(result.id)
      .select('+tokenHash');

    expect(invitation).not.toBeNull();
    expect(invitation!.email).toBe('employee@supportflow.local');
    expect(invitation!.role).toBe('employee');
    expect(invitation!.status).toBe('pending');
    expect(invitation!.tokenHash).not.toBe(result.token);
    expect(invitation!.tokenHash).toHaveLength(64);
  });

  it('resends a pending invitation and invalidates the previous token', async () => {
    const { user, organization } = await createTestOrganization();

    const firstInvitation = await createInvitation({
      organizationId: organization._id.toString(),
      invitedBy: user._id.toString(),
      email: 'employee@supportflow.local',
      role: 'employee',
    }, mockSendEmail);

    const secondInvitation = await createInvitation({
      organizationId: organization._id.toString(),
      invitedBy: user._id.toString(),
      email: 'employee@supportflow.local',
      role: 'agent',
    }, mockSendEmail);

    expect(secondInvitation.resent).toBe(true);
    expect(secondInvitation.id).toBe(firstInvitation.id);
    expect(secondInvitation.token).not.toBe(firstInvitation.token);

    const invitation = await Invitation.findById(
      secondInvitation.id,
    ).select('+tokenHash');

    expect(invitation).not.toBeNull();
    expect(invitation!.role).toBe('agent');

    const acceptedOldToken = await acceptInvitation({
      token: firstInvitation.token,
      name: 'Test Employee',
      password: 'Employee@123',
    }).catch((error: unknown) => error);

    expect(acceptedOldToken).toBeInstanceOf(Error);

    expect(
      await User.findOne({
        email: 'employee@supportflow.local',
        organizationId: organization._id,
      }),
    ).toBeNull();
  });

  it('rejects an invitation for an existing organization member', async () => {
    const { user, organization } = await createTestOrganization();

    await User.create({
      name: 'Existing Employee',
      email: 'employee@supportflow.local',
      passwordHash: await bcrypt.hash('Employee@123', 10),
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    await expect(
      createInvitation({
        organizationId: organization._id.toString(),
        invitedBy: user._id.toString(),
        email: 'employee@supportflow.local',
        role: 'agent',
      }, mockSendEmail ,),
    ).rejects.toMatchObject({
      statusCode: 409,
      code: 'USER_ALREADY_EXISTS',
    });
  });


  it('rejects an invitation when the inviter is an Employee', async () => {
    const { organization } = await createTestOrganization();

    const employee = await User.create({
      name: 'Test Employee',
      email: 'employee@supportflow.local',
      passwordHash: await bcrypt.hash('Employee@123', 10),
      organizationId: organization._id,
      role: 'employee',
      isActive: true,
    });

    await expect(
      createInvitation(
        {
        organizationId: organization._id.toString(),
        invitedBy: employee._id.toString(),
        email: 'newemployee@supportflow.local',
        role: 'employee',
      },
      mockSendEmail
    ),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'INVITATION_FORBIDDEN',
    });
  });

  it('rejects an invitation when the inviter belongs to another organization', async () => {
    const first = await createTestOrganization();

    const secondOrganizationId = new mongoose.Types.ObjectId();

    const secondOrganization = await Organization.create({
      _id: secondOrganizationId,
      name: 'Another Test Organization',
      slug: 'another-test-organization',
      ownerId: new mongoose.Types.ObjectId(),
      status: 'active',
      settings: { timezone: 'Asia/Kolkata' },
    });

    const secondAdmin = await User.create({
      name: 'Second Admin',
      email: 'secondadmin@supportflow.local',
      passwordHash: await bcrypt.hash('Admin@123', 10),
      organizationId: secondOrganization._id,
      role: 'admin',
      isActive: true,
    });

    await expect(
      createInvitation(
        {
          organizationId: first.organization._id.toString(),
          invitedBy: secondAdmin._id.toString(),
          email: 'newemployee@supportflow.local',
          role: 'employee',
        },
        mockSendEmail
      ),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'INVITATION_FORBIDDEN',
    });
  });

  it('rejects an invitation when the organization is suspended', async () => {
    const { user, organization } = await createTestOrganization();

    await Organization.findByIdAndUpdate(organization._id, {
      status: 'suspended',
    });

    await expect(
      createInvitation(
        {
          organizationId: organization._id.toString(),
          invitedBy: user._id.toString(),
          email: 'newemployee@supportflow.local',
          role: 'employee',
        },
        mockSendEmail
      ),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'ORGANIZATION_UNAVAILABLE',
    });
  });

  it('rejects an invitation when the Admin account is inactive', async () => {
    const { user, organization } = await createTestOrganization();

    await User.findByIdAndUpdate(user._id, {
      isActive: false,
    });

    await expect(
      createInvitation(
        {
          organizationId: organization._id.toString(),
          invitedBy: user._id.toString(),
          email: 'newemployee@supportflow.local',
          role: 'employee',
        },
        mockSendEmail
      ),
    ).rejects.toMatchObject({
      statusCode: 403,
      code: 'INVITATION_FORBIDDEN',
    });
  });

  it('rejects an admin role when creating an invitation', async () => {
    const { user, organization } = await createTestOrganization();

    await expect(
      createInvitation(
        {
          organizationId: organization._id.toString(),
          invitedBy: user._id.toString(),
          email: 'newadmin@supportflow.local',
          role: 'admin' as 'employee',
        },
        mockSendEmail
      ),
    ).rejects.toMatchObject({
      statusCode: 400,
      code: 'INVALID_INVITATION_ROLE',
    });
  });


it('accepts a valid employee invitation', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'employee@supportflow.local',
    role: 'employee',
  }, mockSendEmail);

  const result = await acceptInvitation({
    token: invitation.token,
    name: 'Test Employee',
    password: 'Employee@123',
  });

  expect(result.user.email).toBe('employee@supportflow.local');
  expect(result.user.name).toBe('Test Employee');
  expect(result.user.role).toBe('employee');
  expect(result.user.organizationId).toBe(
    organization._id.toString(),
  );

  const storedUser = await User.findById(result.user.id)
    .select('+passwordHash');

  expect(storedUser).not.toBeNull();

  expect(
    await bcrypt.compare(
      'Employee@123',
      storedUser!.passwordHash,
    ),
  ).toBe(true);

  const storedInvitation = await Invitation.findById(
    invitation.id,
  );

  expect(storedInvitation!.status).toBe('accepted');
  expect(storedInvitation!.acceptedAt).toBeInstanceOf(Date);
});

it('accepts a valid agent invitation', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'agent@supportflow.local',
    role: 'agent',
  }, mockSendEmail);

  const result = await acceptInvitation({
    token: invitation.token,
    name: 'Test Agent',
    password: 'Agent@123',
  });

  expect(result.user.email).toBe('agent@supportflow.local');
  expect(result.user.role).toBe('agent');
  expect(result.user.organizationId).toBe(
    organization._id.toString(),
  );
});


it('rejects an expired invitation', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'expired@supportflow.local',
    role: 'employee',
  }, mockSendEmail);

  await Invitation.findByIdAndUpdate(invitation.id, {
    expiresAt: new Date(Date.now() - 1000),
  });

  await expect(
    acceptInvitation({
      token: invitation.token,
      name: 'Expired Employee',
      password: 'Employee@123',
    }),
  ).rejects.toMatchObject({
    code: 'INVALID_OR_EXPIRED_INVITATION',
  });

  expect(
    await User.findOne({ email: 'expired@supportflow.local' }),
  ).toBeNull();

  const storedInvitation = await Invitation.findById(
    invitation.id,
  );

  expect(storedInvitation!.status).toBe('pending');
});

it('rejects a revoked invitation', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'revoked@supportflow.local',
    role: 'employee',
  }, mockSendEmail);

  await Invitation.findByIdAndUpdate(invitation.id, {
    status: 'revoked',
    revokedAt: new Date(),
  });

  await expect(
    acceptInvitation({
      token: invitation.token,
      name: 'Revoked Employee',
      password: 'Employee@123',
    }),
  ).rejects.toMatchObject({
    code: 'INVALID_OR_EXPIRED_INVITATION',
  });

  expect(
    await User.findOne({ email: 'revoked@supportflow.local' }),
  ).toBeNull();
});

it('rejects a previously accepted invitation token', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'accepted@supportflow.local',
    role: 'employee',
  }, mockSendEmail);

  await acceptInvitation({
    token: invitation.token,
    name: 'Accepted Employee',
    password: 'Employee@123',
  });

  await expect(
    acceptInvitation({
      token: invitation.token,
      name: 'Another Employee',
      password: 'Another@123',
    }),
  ).rejects.toMatchObject({
    code: 'INVALID_OR_EXPIRED_INVITATION',
  });

  const users = await User.find({
    email: 'accepted@supportflow.local',
    organizationId: organization._id,
  });

  expect(users).toHaveLength(1);
});

it('rejects an invalid invitation token', async () => {
  await expect(
    acceptInvitation({
      token: 'invalid-token',
      name: 'Invalid Employee',
      password: 'Employee@123',
    }),
  ).rejects.toMatchObject({
    code: 'INVALID_INVITATION_TOKEN',
  });
});



it('rejects an invitation when its organization is inactive', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'inactive@supportflow.local',
    role: 'employee',
  }, mockSendEmail ,);

  await Organization.findByIdAndUpdate(organization._id, {
    status: 'suspended',
  });

  await expect(
    acceptInvitation({
      token: invitation.token,
      name: 'Inactive Employee',
      password: 'Employee@123',
    }),
  ).rejects.toMatchObject({
    code: 'ORGANIZATION_UNAVAILABLE',
  });

  expect(
    await User.findOne({
      email: 'inactive@supportflow.local',
      organizationId: organization._id,
    }),
  ).toBeNull();

  const storedInvitation = await Invitation.findById(
    invitation.id,
  );

  expect(storedInvitation!.status).toBe('pending');
});



it('does not accept an invitation if the invited person has already joined', async () => {
  const { user, organization } = await createTestOrganization();

  const invitation = await createInvitation({
    organizationId: organization._id.toString(),
    invitedBy: user._id.toString(),
    email: 'existing@supportflow.local',
    role: 'employee',
  } , mockSendEmail ,);

  await User.create({
    name: 'Existing Employee',
    email: 'existing@supportflow.local',
    passwordHash: await bcrypt.hash('Employee@123', 10),
    organizationId: organization._id,
    role: 'employee',
    isActive: true,
  });

  await expect(
    acceptInvitation({
      token: invitation.token,
      name: 'Duplicate Employee',
      password: 'Another@123',
    }),
  ).rejects.toMatchObject({
    code: 'USER_ALREADY_EXISTS',
  });

  const users = await User.find({
    email: 'existing@supportflow.local',
    organizationId: organization._id,
  });

  expect(users).toHaveLength(1);

  const storedInvitation = await Invitation.findById(
    invitation.id,
  );

  expect(storedInvitation!.status).toBe('pending');
});


it('does not create an invitation when email delivery fails', async () => {
  const { user, organization } = await createTestOrganization();

  const failingEmailSender = async () => {
    throw new Error('Resend delivery failed');
  };

  await expect(
    createInvitation(
      {
        organizationId: organization._id.toString(),
        invitedBy: user._id.toString(),
        email: 'failure@example.com',
        role: 'employee',
      },
      failingEmailSender,
    ),
  ).rejects.toThrow('Resend delivery failed');

  const invitation = await Invitation.findOne({
    organizationId: organization._id,
    email: 'failure@example.com',
  });

  expect(invitation).toBeNull();
});


it('allows only one of two concurrent acceptance attempts', async () => {
  const { organization } = await createTestOrganization();

  const invitation = await createInvitation(
    {
      organizationId: organization._id.toString(),
      invitedBy: organization.ownerId.toString(),
      email: 'concurrent@supportflow.local',
      role: 'employee',
    },
    mockSendEmail,
  );

  const attempts = await Promise.allSettled([
    acceptInvitation({
      token: invitation.token,
      name: 'Concurrent Employee One',
      password: 'Employee@123',
    }),
    acceptInvitation({
      token: invitation.token,
      name: 'Concurrent Employee Two',
      password: 'Employee@123',
    }),
  ]);

  const successfulAttempts = attempts.filter(
    (attempt) => attempt.status === 'fulfilled',
  );

  const failedAttempts = attempts.filter(
    (attempt) => attempt.status === 'rejected',
  );

  expect(successfulAttempts).toHaveLength(1);
  expect(failedAttempts).toHaveLength(1);

  const users = await User.find({
    organizationId: organization._id,
    email: 'concurrent@supportflow.local',
  });

  expect(users).toHaveLength(1);

  const storedInvitation = await Invitation.findById(invitation.id);

  expect(storedInvitation?.status).toBe('accepted');
});


  afterAll(async () => {
    await disconnectDatabase();
  });
});
