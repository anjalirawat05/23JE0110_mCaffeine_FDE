import 'dotenv/config';
import mongoose from 'mongoose';
import { createApp } from './app.js';
import { getJwtSecret, getCookieOptions } from './config/jwt.js';
import User from './models/User.js';
import PurchaseOrder from './models/PurchaseOrder.js';

const port = Number(process.env.PORT || 3000);
if (!process.env.MONGODB_URI) {
  console.error(JSON.stringify({ timestamp: new Date().toISOString(), message: 'MONGODB_URI is not configured' }));
  process.exit(1);
}

try {
  getJwtSecret();
  getCookieOptions();

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    message: 'MongoDB connected successfully.',
  }));

  // Ensure unique indexes exist before accepting requests.
  await Promise.all([User.init(), PurchaseOrder.init()]);

  createApp().listen(port, () => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      message: `Server listening on port ${port}`,
    }));
  });
} catch {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    message:
      'Backend startup failed. Check database and JWT configuration.',
  }));

  await mongoose.disconnect();
  process.exit(1);
}
