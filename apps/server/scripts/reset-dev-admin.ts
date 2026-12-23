import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { resolve } from 'node:path';
import { User } from '../src/models/User.js';

const ADMIN_EMAIL = 'employee1@supportflow.local';
const ORGANIZATION_ID = '6b0d513c7222ed85767f3c34';
const EXPECTED_DATABASE = 'supportflow';

async function readHiddenPassword(): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new Error('Run this script in an interactive terminal.');
  }

  return new Promise((resolvePassword, reject) => {
    let password = '';

    process.stdout.write('Enter your new admin password: ');
    process.stdin.setRawMode(true);
    process.stdin.resume();
    process.stdin.setEncoding('utf8');

    const cleanup = () => {
      process.stdin.removeListener('data', onData);
      process.stdin.setRawMode(false);
      process.stdin.pause();
    };

    const onData = (chunk: string) => {
      for (const character of chunk) {
        if (character === '\u0003') {
          cleanup();
          process.stdout.write('\nPassword reset cancelled.\n');
          reject(new Error('Cancelled'));
          return;
        }

        if (character === '\r' || character === '\n') {
          cleanup();
          process.stdout.write('\n');
          resolvePassword(password);
          return;
        }

        if (character === '\u007f' || character === '\b') {
          password = password.slice(0, -1);
          continue;
        }

        if (character >= ' ' && character <= '~') {
          password += character;
        }
      }
    };

    process.stdin.on('data', onData);
  });
}

async function main() {
  const envPath = resolve(process.cwd(), 'apps/server/.env');
  process.stdout.write(`Loading configuration from ${envPath}\n`);

  // Load the backend environment file explicitly.
  const dotenv = await import('dotenv');
  dotenv.config({ path: envPath });

  const mongoUri = process.env.MONGO_URI;

  if (!mongoUri) {
    throw new Error('MONGO_URI is missing.');
  }

  const databaseUrl = new URL(mongoUri);
  const databaseName = databaseUrl.pathname.replace(/^\//, '');

  if (
    !['127.0.0.1', 'localhost'].includes(databaseUrl.hostname) ||
    databaseName !== EXPECTED_DATABASE
  ) {
    throw new Error(
      'Safety check failed. Only the local supportflow database is allowed.',
    );
  }

  const password = await readHiddenPassword();

  if (password.length < 8 || password.length > 72) {
    throw new Error('Password must contain between 8 and 72 characters.');
  }

  await mongoose.connect(mongoUri);

  const user = await User.findOne({
    email: ADMIN_EMAIL,
    organizationId: new mongoose.Types.ObjectId(ORGANIZATION_ID),
    role: 'admin',
  });

  if (!user) {
    throw new Error('Expected development Admin account was not found.');
  }

  const passwordHash = await bcrypt.hash(password, 12);

  const result = await User.updateOne(
    {
      _id: user._id,
      email: ADMIN_EMAIL,
      organizationId: new mongoose.Types.ObjectId(ORGANIZATION_ID),
      role: 'admin',
    },
    {
      $set: { passwordHash },
    },
  );

  if (result.modifiedCount !== 1) {
    throw new Error('Password update was not confirmed.');
  }

  console.log('Development Admin password updated successfully.');
  console.log(`Account: ${ADMIN_EMAIL}`);
  console.log('Organization: SupportFlow Development');
}

main()
  .catch((error: unknown) => {
    console.error(
      'Password reset failed:',
      error instanceof Error ? error.message : 'Unknown error',
    );
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect();
    }
  });