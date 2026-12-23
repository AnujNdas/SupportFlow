
import bcrypt from 'bcryptjs';
import jwt, { type SignOptions } from 'jsonwebtoken';
import mongoose from 'mongoose';

import { env } from '../config/env.js';
import { User, type IUser } from '../models/User.js';
import { Organization } from '../models/Organization.js';
import { AppError } from '../utils/app-error.js';

interface RegisterOrganizationInput {
  organizationName: string;
  name: string;
  email: string;
  password: string;
}

interface LoginInput {
  organizationSlug: string;
  email: string;
  password: string;
}

interface AuthResult {
  token: string;
  user: {
    id: string;
    name: string;
    email: string;
    organizationId: string;
    role: IUser['role'];
    isActive: boolean;
  };
  organization: {
    id: string;
    name: string;
    slug: string;
  };
}

function createToken(userId: string, organizationId: string): string {
  return jwt.sign(
    { sub: userId, organizationId },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as SignOptions['expiresIn'] },
  );
}

function createAuthResult(
  user: IUser & { _id: mongoose.Types.ObjectId },
  organization: {
    _id: mongoose.Types.ObjectId;
    name: string;
    slug: string;
  },
): AuthResult {
  const userId = user._id.toString();
  const organizationId = organization._id.toString();

  return {
    token: createToken(userId, organizationId),
    user: {
      id: userId,
      name: user.name,
      email: user.email,
      organizationId,
      role: user.role,
      isActive: user.isActive,
    },
    organization: {
      id: organizationId,
      name: organization.name,
      slug: organization.slug,
    },
  };
}

function createOrganizationSlug(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 90)
    .replace(/-+$/g, '');

  if (!slug) {
    throw new AppError(
      400,
      'INVALID_ORGANIZATION_NAME',
      'Organization name cannot generate a valid slug',
    );
  }

  return slug;
}

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

export async function registerOrganization(
  input: RegisterOrganizationInput,
): Promise<AuthResult> {
  const organizationName = input.organizationName.trim();
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  const slug = createOrganizationSlug(organizationName);

  const passwordHash = await bcrypt.hash(input.password, 12);

  const session = await mongoose.startSession();

  let result: AuthResult | undefined;

  try {
    await session.withTransaction(async () => {

      const existingOrganization = await Organization.findOne({
        slug,
      }).session(session);

      if (existingOrganization) {
        throw new AppError(
          409,
          'ORGANIZATION_SLUG_ALREADY_EXISTS',
          'An organization with a similar name already exists. Please choose a different organization name.',
        );
      }

      const organization = new Organization({
        name: organizationName,
        slug,
        ownerId: new mongoose.Types.ObjectId(),
        status: 'active',
        settings: {
          timezone: 'Asia/Kolkata',
        },
      });

      const user = new User({
        name,
        email,
        passwordHash,
        organizationId: organization._id,
        role: 'admin',
        isActive: true,
      });

      organization.ownerId = user._id;

      await organization.save({ session });
      await user.save({ session });

      result = createAuthResult(user, organization);
    });
  } catch (error: unknown) {
    if (error instanceof AppError) {
      throw error;
    }

    if (isDuplicateKeyError(error)) {
      throw new AppError(
        409,
        'REGISTRATION_CONFLICT',
        'An account or organization with these details already exists',
      );
    }

    throw error;
  } finally {
    await session.endSession();
  }

  if (!result) {
    throw new AppError(
      500,
      'REGISTRATION_FAILED',
      'Organization registration could not be completed',
    );
  }

  return result;
}

export async function loginUser(input: LoginInput): Promise<AuthResult> {
  const email = input.email.trim().toLowerCase();
  const organizationSlug = input.organizationSlug.trim().toLowerCase();

  const organization = await Organization.findOne({
    slug: organizationSlug,
    status: 'active',
  });

  if (!organization) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid organization, email or password',
    );
  }

  const user = await User.findOne({
    email,
    organizationId: organization._id,
  }).select('+passwordHash');

  if (!user) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid organization, email or password',
    );
  }

  const passwordMatches = await bcrypt.compare(
    input.password,
    user.passwordHash,
  );

  if (!passwordMatches) {
    throw new AppError(
      401,
      'INVALID_CREDENTIALS',
      'Invalid organization, email or password',
    );
  }

  if (!user.isActive) {
    throw new AppError(
      403,
      'ACCOUNT_INACTIVE',
      'Your account is inactive',
    );
  }

  return createAuthResult(user, organization);
}
