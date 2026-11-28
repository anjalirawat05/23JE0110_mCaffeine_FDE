import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import User from './src/models/User.js';
import PurchaseOrder from './src/models/PurchaseOrder.js';

const users = [
  {
    username: 'creator1',
    roles: ['CREATOR'],
    passwordVariable: 'SEED_CREATOR1_PASSWORD',
  },
  {
    username: 'creator2',
    roles: ['CREATOR'],
    passwordVariable: 'SEED_CREATOR2_PASSWORD',
  },
  {
    username: 'approver1',
    roles: ['APPROVER'],
    passwordVariable: 'SEED_APPROVER1_PASSWORD',
  },
  {
    username: 'lead1',
    roles: ['CREATOR', 'APPROVER'],
    passwordVariable: 'SEED_LEAD1_PASSWORD',
  },
];

async function seed() {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI is required.');
  }

  // Validate configuration before writing anything.
  for (const user of users) {
    const password = process.env[user.passwordVariable];
    if (
      !password ||
      password.length < 12 ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      throw new Error(
        `${user.passwordVariable} must contain at least 12 characters and at most 72 UTF-8 bytes.`,
      );
    }
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  // Wait for unique indexes before inserting seed data.
  await Promise.all([User.init(), PurchaseOrder.init()]);

  for (const user of users) {
    const existing = await User.findOne({ username: user.username });

    if (existing) {
      const sameRoles =
        [...existing.roles].sort().join(',') ===
        [...user.roles].sort().join(',');

      if (!sameRoles) {
        throw new Error(
          `Existing roles for ${user.username} differ from the test setup.`,
        );
      }

      console.log(`Skipped existing user: ${user.username}`);
      continue;
    }

    const passwordHash = await bcrypt.hash(
      process.env[user.passwordVariable],
      12,
    );

    await User.create({
      username: user.username,
      roles: user.roles,
      passwordHash,
    });

    console.log(`Created user: ${user.username}`);
  }
}

try {
  await seed();
} catch (error) {
  console.error(
    JSON.stringify({
      timestamp: new Date().toISOString(),
      message: 'User seeding failed.',
      errorType: error.name,
      detail: error.name === 'Error' ? error.message : undefined,
    }),
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
