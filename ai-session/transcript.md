# Review assignment and samples

> here is the assignment that i need to create along with the samples. go through the assignment properly and dont start doing anything, just tell me if you understood it clearly
>
> User context
>
> Attachments:
> - PEP Brands FDE Technical Assignment.pdf: `~/Downloads/FDE_Assignment/PEP Brands FDE Technical Assignment.pdf`
> - sample_1_digital.pdf: `~/Downloads/FDE_Assignment/sample_1_digital.pdf`
> - sample_2_mismatch.pdf: `~/Downloads/FDE_Assignment/sample_2_mismatch.pdf`
> - sample_3_resent.pdf: `~/Downloads/FDE_Assignment/sample_3_resent.pdf`
> - sample_4_garbled.pdf: `~/Downloads/FDE_Assignment/sample_4_garbled.pdf`

>
> - Ran `@'
> import pymupdf
> from pathlib import Path
> for p in Path(r'C:\Users\anjal\Downloads\FDE_Assignment').glob('*.pdf'):
>  print('\nFILE:',p.name)
>  d=pymupdf.open(p)
>  for i,page in enumerate(d):
>   print('\nPAGE',i+1,'\n',page.get_text())
> '@ | python -`
>
> - Ran `@'
> import importlib.util, shutil
> for m in ['pypdf','pdfplumber','fitz']:
>  print(m, bool(importlib.util.find_spec(m)))
> print('pdftotext',shutil.which('pdftotext'))
> '@ | python -`
>
> - Ran `Get-ChildItem -LiteralPath 'C:/Users/anjal/.codex' -Filter python.exe -Recurse -ErrorAction SilentlyContinue | Select-Object -First 10 -ExpandProperty FullName`
>
> - Ran `python -m pip install --target .codex_pdf_reader pypdf`
>
> - Ran `@'
> import sys
> sys.path.insert(0,'.codex_pdf_reader')
> from pypdf import PdfReader
> from pathlib import Path
> for p in Path(r'C:\Users\anjal\Downloads\FDE_Assignment').glob('*.pdf'):
>  print('\nFILE:',p.name)
>  for i,page in enumerate(PdfReader(p).pages):
>   print('\nPAGE',i+1,'\n',page.extract_text())
> '@ | python -`
>
> - Ran `$readerPath = (Resolve-Path -LiteralPath '.codex_pdf_reader').Path
> if ($readerPath -eq 'C:\Users\anjal\Downloads\Mcaffeine\.codex_pdf_reader') { Remove-Item -LiteralPath $readerPath -Recurse -Force }`
>
> </details>
</details>

Yes, I’ve read the assignment and inspected all four samples. I understand the requirements clearly.

The goal is a live PO management app with:

- Secure login, four test users, and server-enforced roles and ownership rules.
- Draft → Submitted → Approved/Rejected workflow, rejection reasons, resubmission, and an append-only action history. Nobody can approve or reject their own PO.
- Hosted database, original PDFs in object storage, database-backed duplicate prevention, health check, logs, and environment-based secrets.
- Digital PDF extraction into editable fields and line items, with server-side validation before submission. Unreadable PDFs must allow manual entry; OCR is optional.
- A public repository, live URL, test logins, README, and full unedited AI conversation export.

I also noticed that samples 1 and 3 contain **five line items totaling ₹2,54,200**, whereas the brief’s illustrative PO has three. Sample 2 deliberately totals ₹1,24,500 in its lines but prints ₹1,42,500. Sample 3 duplicates sample 1’s PO number, and sample 4’s extracted text is garbled.

The deadline is **28 November 2026, 10:00 PM IST**. I haven’t started implementation.

:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\PEP Brands FDE Technical Assignment.pdf" purpose="source"}
:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_1_digital.pdf" purpose="source"}
:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_2_mismatch.pdf" purpose="source"}
:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_3_resent.pdf" purpose="source"}
:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_4_garbled.pdf" purpose="source"}

> create separate folders for frontend and backend, for backend we will be using node.js and mongodb, and for frontend we are using react js

</details>

Created separate folders:

```text
Mcaffeine/
├── frontend/   # React.js
├── backend/    # Node.js + MongoDB
└── README
```

Added `.gitkeep` files so Git can track the empty folders.

> we use React(vite) & Supabase Storage (or Cloudinary) for PDF files.also set up .gitignore.env.example, and the /health route.

>
> The Vite scaffolder cancelled because `frontend` already contains `.gitkeep`. I’ll create the minimal Vite setup directly and use Supabase Storage as the PDF storage option.
>
> >
> The scaffold and configuration files are in place. `/health` now pings MongoDB and returns `503` if the check fails. Dependencies are installing; next I’ll run the health-route tests and frontend build. Live connectivity will require your MongoDB and Supabase credentials.
>
> </details>

Set up:

- React + Vite frontend.
- Node.js/Express backend with MongoDB.
- Supabase Storage client configuration for PDFs.
- Root `.gitignore` and separate `.env.example` files.
- `/health`: returns `200` after a successful MongoDB ping, otherwise `503`.
- README with local setup instructions.

Verified: frontend build and all three health-route tests pass.

MongoDB and Supabase credentials still need configuring. PDF upload routes aren’t implemented yet.

> Before modifying or creating any file, briefly explain what you are changing and show the diff/code blocks in chat so I can review and approve them.

Understood. Before creating or modifying any file, I’ll briefly explain the proposed changes and show the exact diff or code blocks here. I’ll wait for your approval before applying them.

> Now create the MongoDB models for User and PurchaseOrder, and write seed.js for the 4 test users.

</details>

I propose adding two Mongoose models and `backend/seed.js`, plus a seed command and `bcryptjs` dependency.

Money will use integer paise, dates will use `YYYY-MM-DD`, and PO numbers will have a database unique index. The seed script will create missing users without overwriting existing passwords.

No files have been changed yet.

**`backend/src/models/User.js`**

```js
import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    username: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    roles: {
      type: [{ type: String, enum: ['CREATOR', 'APPROVER'] }],
      required: true,
      validate: {
        validator: (roles) =>
          roles.length > 0 && new Set(roles).size === roles.length,
        message: 'At least one role is required; roles cannot repeat.',
      },
    },
  },
  { timestamps: true },
);

export default mongoose.model('User', userSchema);
```

**`backend/src/models/PurchaseOrder.js`**

```js
import mongoose from 'mongoose';

const { Schema } = mongoose;

const money = () => ({
  type: Number,
  required: true,
  min: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: 'Money must be an integer number of paise.',
  },
});

const lineItemSchema = new Schema({
  sku: { type: String, required: true, trim: true },
  description: { type: String, required: true, trim: true },
  quantity: {
    type: Number,
    required: true,
    validate: {
      validator: (value) => Number.isFinite(value) && value > 0,
      message: 'Quantity must be positive.',
    },
  },
  unitPricePaise: {
    ...money(),
    min: 1,
  },
  lineTotalPaise: money(),
});

const actionSchema = new Schema(
  {
    actor: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    action: {
      type: String,
      enum: ['SUBMIT', 'APPROVE', 'REJECT', 'RESUBMIT'],
      required: true,
    },
    at: { type: Date, default: Date.now, required: true },
    remark: {
      type: String,
      trim: true,
      required() {
        return this.action === 'REJECT';
      },
    },
  },
  { _id: true },
);

function isIsoDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return (
    !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === value
  );
}

const purchaseOrderSchema = new Schema(
  {
    poNumber: {
      type: String,
      required: true,
      trim: true,
      uppercase: true,
      unique: true,
    },
    poDate: {
      type: String,
      required: true,
      validate: {
        validator: isIsoDate,
        message: 'PO date must be a valid YYYY-MM-DD date.',
      },
    },
    vendorName: { type: String, required: true, trim: true },
    creator: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
    },
    status: {
      type: String,
      enum: ['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'],
      default: 'DRAFT',
      required: true,
    },
    lineItems: { type: [lineItemSchema], default: [] },
    documentTotalPaise: money(),
    extractionMethod: {
      type: String,
      enum: ['text_layer', 'manual', 'ocr'],
      required: true,
    },
    originalPdf: {
      bucket: { type: String, required: true, trim: true },
      path: { type: String, required: true, trim: true },
      filename: { type: String, required: true, trim: true },
    },
    actionHistory: { type: [actionSchema], default: [] },
  },
  { timestamps: true, optimisticConcurrency: true },
);

purchaseOrderSchema.index({ creator: 1, createdAt: -1 });
purchaseOrderSchema.index({ status: 1, createdAt: -1 });

export default mongoose.model('PurchaseOrder', purchaseOrderSchema);
```

These schemas store complete reviewable drafts. Incomplete extraction results can remain in the review form until the required fields are filled. Workflow permissions, totals checks, and append-only history enforcement will belong in the backend service/routes when we implement them.

**`backend/seed.js`**

Passwords will come from environment variables and be hashed with bcrypt. The script will not print them.

```js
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
```

**Changes to `backend/package.json`:**

```diff
-  "scripts": { "dev": "node --watch src/server.js", "start": "node src/server.js", "test": "node --test" },
+  "scripts": { "dev": "node --watch src/server.js", "start": "node src/server.js", "test": "node --test", "seed": "node seed.js" },
```

Add this dependency:

```json
"bcryptjs": "^3.0.2"
```

Installing it will also update `backend/package-lock.json`.

**Append to `backend/.env.example`:**

```dotenv
SEED_CREATOR1_PASSWORD=
SEED_CREATOR2_PASSWORD=
SEED_APPROVER1_PASSWORD=
SEED_LEAD1_PASSWORD=
```

Do you approve these changes, including installing `bcryptjs` and updating the lockfile? I’ll create and verify the files after approval; running the seed against MongoDB will be a separate step.

> yes

</details>

Created the approved files:

- `backend/src/models/User.js`
- `backend/src/models/PurchaseOrder.js`
- `backend/seed.js`

Added bcrypt hashing, seed password variables, and `npm run seed`.

Schema validation, bcrypt verification, and all three existing tests passed. The seed has **not** been run against MongoDB.

> lets move to building the login part

</details>

I propose building the complete login flow: username/password login, session restoration after refresh, and logout.

Sessions will live in MongoDB, with only a session ID in an HttpOnly cookie. Roles will come from the database on each authenticated request. This follows the [Express session](https://expressjs.com/en/resources/middleware/session/) and [MongoDB session store](https://github.com/jdesboeufs/connect-mongo) approach.

**No files have been changed.** Below are the proposed changes for approval.

### 1. Add `backend/src/routes/auth.js`

Includes input validation, bcrypt verification, generic login errors, rate limiting, session regeneration, and origin checks for login/logout.

```js
import { Router } from 'express';
import session from 'express-session';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import User from '../models/User.js';

const dummyHash = await bcrypt.hash('unused-comparison-password', 12);

const publicUser = (user) => ({
  id: String(user._id),
  username: user.username,
  roles: [...user.roles],
});

export function createAuthRouter({
  store,
  secret,
  frontendOrigin,
  production = false,
  sameSite = 'lax',
  findUser = (filter) => User.findOne(filter).select('+passwordHash'),
}) {
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }
  if (!store) throw new Error('A session store is required.');
  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('Invalid SESSION_COOKIE_SAME_SITE.');
  }
  if (sameSite === 'none' && !production) {
    throw new Error('Cross-site cookies require production HTTPS.');
  }

  const router = Router();
  const cookieOptions = {
    httpOnly: true,
    secure: production,
    sameSite,
    path: '/',
  };

  router.use((_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  router.use((req, res, next) => {
    if (
      !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
      req.get('origin') !== frontendOrigin
    ) {
      return res.status(403).json({ message: 'Request origin is not allowed.' });
    }
    next();
  });

  router.use(session({
    name: 'po.sid',
    secret,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
      ...cookieOptions,
      maxAge: 8 * 60 * 60 * 1000,
    },
  }));

  const loginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many login attempts. Please try again later.' },
  });

  router.post('/login', loginLimiter, async (req, res) => {
    const { username, password } = req.body ?? {};

    if (
      typeof username !== 'string' ||
      !username.trim() ||
      username.length > 100 ||
      typeof password !== 'string' ||
      !password ||
      Buffer.byteLength(password, 'utf8') > 72
    ) {
      return res.status(400).json({
        message: 'Enter a valid username and password.',
      });
    }

    const user = await findUser({
      username: username.trim().toLowerCase(),
    });

    const matches = await bcrypt.compare(
      password,
      user?.passwordHash ?? dummyHash,
    );

    if (!user || !matches) {
      return res.status(401).json({
        message: 'Invalid username or password.',
      });
    }

    await new Promise((resolve, reject) => {
      req.session.regenerate((error) => error ? reject(error) : resolve());
    });

    req.session.userId = String(user._id);

    await new Promise((resolve, reject) => {
      req.session.save((error) => error ? reject(error) : resolve());
    });

    res.json({ user: publicUser(user) });
  });

  router.get('/me', async (req, res) => {
    if (!req.session.userId) {
      return res.status(401).json({ message: 'Please log in.' });
    }

    const user = await findUser({ _id: req.session.userId });

    if (!user) {
      await new Promise((resolve, reject) => {
        req.session.destroy((error) => error ? reject(error) : resolve());
      });
      res.clearCookie('po.sid', cookieOptions);
      return res.status(401).json({ message: 'Please log in.' });
    }

    res.json({ user: publicUser(user) });
  });

  router.post('/logout', async (req, res) => {
    await new Promise((resolve, reject) => {
      req.session.destroy((error) => error ? reject(error) : resolve());
    });

    res.clearCookie('po.sid', cookieOptions);
    res.sendStatus(204);
  });

  return router;
}
```

### 2. Connect authentication to Express

In `backend/src/app.js`, accept an authentication router and mount it before the existing 404 handler:

```diff
-export function createApp({ checkDatabase = async () => {
+export function createApp({ authRouter, checkDatabase = async () => {
```

```diff
-  app.use(cors({ origin: process.env.FRONTEND_URL || 'http://localhost:5173' }));
+  if (process.env.TRUST_PROXY === '1') app.set('trust proxy', 1);
+  app.use(cors({
+    origin: process.env.FRONTEND_URL || 'http://localhost:5173',
+    credentials: true,
+  }));
```

Immediately before the 404 handler:

```js
if (authRouter) app.use('/api/auth', authRouter);
```

In `backend/src/server.js`, add:

```js
import MongoStore from 'connect-mongo';
import { createAuthRouter } from './routes/auth.js';
```

Replace the existing `try/catch` with:

```js
try {
  // Validate session configuration before connecting.
  const secret = process.env.SESSION_SECRET;
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  const store = MongoStore.create({
    client: mongoose.connection.getClient(),
    collectionName: 'sessions',
  });

  store.on('error', () => {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      message: 'Session storage failed.',
    }));
  });

  const authRouter = createAuthRouter({
    store,
    secret,
    frontendOrigin:
      process.env.FRONTEND_URL || 'http://localhost:5173',
    production: process.env.NODE_ENV === 'production',
    sameSite: process.env.SESSION_COOKIE_SAME_SITE || 'lax',
  });

  createApp({ authRouter }).listen(port, () => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      message: `Server listening on port ${port}`,
    }));
  });
} catch {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    message:
      'Backend startup failed. Check database and session configuration.',
  }));
  await mongoose.disconnect();
  process.exit(1);
}
```

### 3. Replace `frontend/src/main.jsx`

This adds an accessible login form, loading/error states, session restoration, and a signed-in screen with logout. The PO dashboard comes later.

```jsx
import React, { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';

const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

async function authRequest(path, options = {}) {
  const response = await fetch(`${API_URL}/api/auth${path}`, {
    credentials: 'include',
    ...options,
  });

  if (response.status === 204) return null;

  const data = await response.json();
  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    throw error;
  }

  return data.user;
}

function App() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    authRequest('/me')
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((failure) => {
        if (active && failure.status !== 401) {
          setError('Unable to reach the server. Please try again.');
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => { active = false; };
  }, []);

  async function login(event) {
    event.preventDefault();
    setBusy(true);
    setError('');

    try {
      const currentUser = await authRequest('/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password }),
      });
      setUser(currentUser);
      setPassword('');
    } catch (failure) {
      setError(
        failure.status
          ? failure.message
          : 'Unable to reach the server. Please try again.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');

    try {
      await authRequest('/logout', { method: 'POST' });
      setUser(null);
      setPassword('');
    } catch {
      setError('Unable to log out. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <main>
      <h1>PEP Brands PO Manager</h1>

      {checking ? (
        <p role="status">Checking your session…</p>
      ) : user ? (
        <section aria-label="Your account">
          <h2>Welcome, {user.username}</h2>
          <p>Roles: {user.roles.join(', ')}</p>
          <button onClick={logout} disabled={busy}>
            {busy ? 'Logging out…' : 'Log out'}
          </button>
        </section>
      ) : (
        <form onSubmit={login}>
          <h2>Log in</h2>

          <p>
            <label htmlFor="username">Username</label>
            <br />
            <input
              id="username"
              name="username"
              autoComplete="username"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              maxLength={100}
              required
              disabled={busy}
            />
          </p>

          <p>
            <label htmlFor="password">Password</label>
            <br />
            <input
              id="password"
              name="password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
              disabled={busy}
            />
          </p>

          <button type="submit" disabled={busy}>
            {busy ? 'Logging in…' : 'Log in'}
          </button>
        </form>
      )}

      {error && <p role="alert">{error}</p>}
    </main>
  );
}

createRoot(document.getElementById('root')).render(
  <React.StrictMode><App /></React.StrictMode>,
);
```

### 4. Dependencies and environment variables

Add to `backend/package.json` dependencies:

```json
"express-session": "^1.18.2",
"connect-mongo": "^5.1.0",
"express-rate-limit": "^8.0.0"
```

Installing these will update `backend/package-lock.json`.

Append to `backend/.env.example`:

```dotenv
NODE_ENV=
SESSION_SECRET=
SESSION_COOKIE_SAME_SITE=
TRUST_PROXY=
```

`SESSION_SECRET` should be a randomly generated secret of at least 32 characters. Locally, cookie settings default to `lax` and HTTP. Deployment over HTTPS enables secure cookies; separate frontend/backend sites may require `SESSION_COOKIE_SAME_SITE=none`.

I’ll leave your actual `.env` untouched.

Do you approve these changes and dependency installation? After applying them, I’ll verify login, invalid credentials, session restoration, logout, and the frontend build without writing to your live database.

> for the router part, i want to add controllers so that the code doesnt become messy..the controllers will have all the functions , while the routes will be redirected to the controllers.. and similarly for the frontend , create hooks and services

Agreed. I’ll revise the login proposal to use thin routes, controllers for request handling, and separate frontend services and hooks.

```text
backend/src/
├── config/
│   ├── session.js          # Session and cookie configuration
│   └── storage.js
├── controllers/
│   └── authController.js   # Login, current user, logout
├── middleware/
│   └── authMiddleware.js   # Session verification, origin check, rate limiter
├── routes/
│   └── authRoutes.js       # Maps endpoints to controller functions
├── models/
│   ├── User.js
│   └── PurchaseOrder.js
├── app.js
└── server.js

frontend/src/
├── components/
│   └── LoginForm.jsx       # Form fields and submission
├── hooks/
│   └── useAuth.js          # User, loading/error state, login/logout
├── services/
│   └── authService.js      # Backend requests
├── App.jsx                # Login or signed-in screen
└── main.jsx               # React entry point
```

The routes will look like this:

```js
router.post('/login', loginLimiter, login);
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', logout);
```

The frontend flow will be:

```text
LoginForm → useAuth → authService → API
```

`authService` will handle requests and response errors; `useAuth` will manage authentication state; components will handle rendering.

No files have changed. I’ll show the full revised code for review before applying it.

> okay

Here is the revised login implementation for review. **No files have been changed.**

The routes map endpoints to controllers. The frontend service handles HTTP requests, while the hook manages authentication state.

### Backend

**New: `backend/src/config/session.js`**

MongoDB stores the sessions. The browser receives an HttpOnly session cookie.

```js
import session from 'express-session';
import MongoStore from 'connect-mongo';

export const SESSION_COOKIE_NAME = 'po.sid';

export function getCookieOptions() {
  const production = process.env.NODE_ENV === 'production';
  const sameSite = process.env.SESSION_COOKIE_SAME_SITE || 'lax';

  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('Invalid SESSION_COOKIE_SAME_SITE.');
  }

  if (sameSite === 'none' && !production) {
    throw new Error('Cross-site cookies require production HTTPS.');
  }

  return {
    httpOnly: true,
    secure: production,
    sameSite,
    path: '/',
  };
}

export function createSessionMiddleware(client) {
  const secret = process.env.SESSION_SECRET;

  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET must contain at least 32 characters.');
  }

  const cookieOptions = getCookieOptions();
  const store = MongoStore.create({
    client,
    collectionName: 'sessions',
  });

  store.on('error', () => {
    console.error(JSON.stringify({
      timestamp: new Date().toISOString(),
      message: 'Session storage failed.',
    }));
  });

  return session({
    name: SESSION_COOKIE_NAME,
    secret,
    store,
    resave: false,
    saveUninitialized: false,
    cookie: {
      ...cookieOptions,
      maxAge: 8 * 60 * 60 * 1000,
    },
  });
}
```

**New: `backend/src/middleware/authMiddleware.js`**

This middleware checks request origins, limits login attempts, and loads the authenticated user from MongoDB.

```js
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import {
  SESSION_COOKIE_NAME,
  getCookieOptions,
} from '../config/session.js';

export function verifyOrigin(req, res, next) {
  const allowedOrigin =
    process.env.FRONTEND_URL || 'http://localhost:5173';

  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.get('origin') !== allowedOrigin
  ) {
    return res.status(403).json({
      message: 'Request origin is not allowed.',
    });
  }

  next();
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.',
  },
});

export async function requireAuth(req, res, next) {
  if (!req.session?.userId) {
    return res.status(401).json({ message: 'Please log in.' });
  }

  const user = await User.findById(req.session.userId);

  if (!user) {
    await new Promise((resolve, reject) => {
      req.session.destroy((error) =>
        error ? reject(error) : resolve(),
      );
    });

    res.clearCookie(SESSION_COOKIE_NAME, getCookieOptions());
    return res.status(401).json({ message: 'Please log in.' });
  }

  req.user = user;
  next();
}
```

**New: `backend/src/controllers/authController.js`**

Passwords and password hashes are never included in responses.

```js
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  SESSION_COOKIE_NAME,
  getCookieOptions,
} from '../config/session.js';

const dummyHash = await bcrypt.hash('unused-comparison-password', 12);

function publicUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    roles: [...user.roles],
  };
}

export async function login(req, res) {
  const { username, password } = req.body ?? {};

  if (
    typeof username !== 'string' ||
    !username.trim() ||
    username.length > 100 ||
    typeof password !== 'string' ||
    !password ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      message: 'Enter a valid username and password.',
    });
  }

  const user = await User.findOne({
    username: username.trim().toLowerCase(),
  }).select('+passwordHash');

  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? dummyHash,
  );

  if (!user || !matches) {
    return res.status(401).json({
      message: 'Invalid username or password.',
    });
  }

  await new Promise((resolve, reject) => {
    req.session.regenerate((error) =>
      error ? reject(error) : resolve(),
    );
  });

  req.session.userId = String(user._id);

  await new Promise((resolve, reject) => {
    req.session.save((error) =>
      error ? reject(error) : resolve(),
    );
  });

  res.json({ user: publicUser(user) });
}

export function getCurrentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function logout(req, res) {
  await new Promise((resolve, reject) => {
    req.session.destroy((error) =>
      error ? reject(error) : resolve(),
    );
  });

  res.clearCookie(SESSION_COOKIE_NAME, getCookieOptions());
  res.sendStatus(204);
}
```

**New: `backend/src/routes/authRoutes.js`**

```js
import { Router } from 'express';
import {
  login,
  getCurrentUser,
  logout,
} from '../controllers/authController.js';
import {
  loginLimiter,
  requireAuth,
} from '../middleware/authMiddleware.js';

const router = Router();

router.post('/login', loginLimiter, login);
router.get('/me', requireAuth, getCurrentUser);
router.post('/logout', logout);

export default router;
```

**Changes: `backend/src/app.js`**

Add imports:

```js
import authRoutes from './routes/authRoutes.js';
import { verifyOrigin } from './middleware/authMiddleware.js';
```

Add `sessionMiddleware` to the existing function parameters:

```diff
-export function createApp({ checkDatabase = async () => {
+export function createApp({ sessionMiddleware, checkDatabase = async () => {
```

Replace the CORS configuration:

```js
if (process.env.TRUST_PROXY === '1') {
  app.set('trust proxy', 1);
}

app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
```

After the existing health route, before the 404 handler:

```js
if (sessionMiddleware) {
  app.use(
    '/api',
    (_req, res, next) => {
      res.set('Cache-Control', 'no-store');
      next();
    },
    verifyOrigin,
    sessionMiddleware,
  );

  app.use('/api/auth', authRoutes);
}
```

This keeps `/health` independent of authentication and session storage.

**Changes: `backend/src/server.js`**

Add:

```js
import { createSessionMiddleware } from './config/session.js';
```

Replace the existing `try/catch`:

```js
try {
  if (
    !process.env.SESSION_SECRET ||
    process.env.SESSION_SECRET.length < 32
  ) {
    throw new Error('SESSION_SECRET is missing or too short.');
  }

  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 5000,
  });

  const sessionMiddleware = createSessionMiddleware(
    mongoose.connection.getClient(),
  );

  createApp({ sessionMiddleware }).listen(port, () => {
    console.log(JSON.stringify({
      timestamp: new Date().toISOString(),
      message: `Server listening on port ${port}`,
    }));
  });
} catch {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    message:
      'Backend startup failed. Check database and session configuration.',
  }));

  await mongoose.disconnect();
  process.exit(1);
}
```

### Frontend

**New: `frontend/src/services/authService.js`**

```js
const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}/api/auth${path}`, {
      credentials: 'include',
      ...options,
    });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  if (response.status === 204) return null;

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error('Unexpected server response. Please try again.');
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    throw error;
  }

  return data.user;
}

export const authService = {
  login(username, password) {
    return request('/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, password }),
    });
  },

  getCurrentUser() {
    return request('/me');
  },

  logout() {
    return request('/logout', { method: 'POST' });
  },
};
```

**New: `frontend/src/hooks/useAuth.js`**

```js
import { useEffect, useState } from 'react';
import { authService } from '../services/authService.js';

export function useAuth() {
  const [user, setUser] = useState(null);
  const [checking, setChecking] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    authService.getCurrentUser()
      .then((currentUser) => {
        if (active) setUser(currentUser);
      })
      .catch((failure) => {
        if (active && failure.status !== 401) {
          setError(failure.message);
        }
      })
      .finally(() => {
        if (active) setChecking(false);
      });

    return () => { active = false; };
  }, []);

  async function login(username, password) {
    setBusy(true);
    setError('');

    try {
      const currentUser = await authService.login(username, password);
      setUser(currentUser);
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function logout() {
    setBusy(true);
    setError('');

    try {
      await authService.logout();
      setUser(null);
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return { user, checking, busy, error, login, logout };
}
```

**New: `frontend/src/components/LoginForm.jsx`**

```jsx
import { useState } from 'react';

export default function LoginForm({ onLogin, busy }) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();

    const succeeded = await onLogin(username, password);
    if (succeeded) setPassword('');
  }

  return (
    <form onSubmit={handleSubmit}>
      <h2>Log in</h2>

      <p>
        <label htmlFor="username">Username</label>
        <br />
        <input
          id="username"
          name="username"
          autoComplete="username"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          maxLength={100}
          required
          disabled={busy}
        />
      </p>

      <p>
        <label htmlFor="password">Password</label>
        <br />
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
          disabled={busy}
        />
      </p>

      <button type="submit" disabled={busy}>
        {busy ? 'Logging in…' : 'Log in'}
      </button>
    </form>
  );
}
```

**New: `frontend/src/App.jsx`**

```jsx
import LoginForm from './components/LoginForm.jsx';
import { useAuth } from './hooks/useAuth.js';

export default function App() {
  const { user, checking, busy, error, login, logout } = useAuth();

  return (
    <main>
      <h1>PEP Brands PO Manager</h1>

      {checking ? (
        <p role="status">Checking your session…</p>
      ) : user ? (
        <section aria-label="Your account">
          <h2>Welcome, {user.username}</h2>
          <p>Roles: {user.roles.join(', ')}</p>
          <button onClick={logout} disabled={busy}>
            {busy ? 'Logging out…' : 'Log out'}
          </button>
        </section>
      ) : (
        <LoginForm onLogin={login} busy={busy} />
      )}

      {error && <p role="alert">{error}</p>}
    </main>
  );
}
```

**Replace: `frontend/src/main.jsx`**

```jsx
import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';

createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
```

### Dependencies and configuration

Add these backend dependencies, updating the lockfile during installation:

```json
"express-session": "^1.18.2",
"connect-mongo": "^5.1.0",
"express-rate-limit": "^8.0.0"
```

Append to `backend/.env.example`:

```dotenv
NODE_ENV=
SESSION_SECRET=
SESSION_COOKIE_SAME_SITE=
TRUST_PROXY=
```

Your actual `.env` stays untouched. `SESSION_SECRET` will need a random value of at least 32 characters.

**Approve this revised code and dependency installation?** After approval, I’ll apply it and verify the login flow, session handling, and frontend build.

> approved

>
> The approved files are in place and dependencies installed successfully. I’m now checking all four user roles, invalid credentials, session cookies, logout, origin checks, and rate limiting using mocked database calls. Your `.env` and live database are untouched.
>
> </details>

Implemented the approved login structure:

- Backend controllers, routes, middleware, and MongoDB session configuration.
- Frontend login component, `useAuth` hook, and authentication service.
- Login, session restoration, logout, and rate limiting.

Authentication checks with mocked database calls, existing health tests, and the frontend build all passed.

Your `.env` is unchanged. Before running, add a random `SESSION_SECRET` of at least 32 characters. Live MongoDB login hasn’t been tested yet.

> JWT has to be used for login and then build all the server role rules from Section 3 of the PDF

</details>

Yes. I’ll replace session authentication with **JWT authentication** and implement every server rule from Section 3, keeping the controller/routes structure.

**No files have changed.** These are the proposed changes for approval.

JWTs will be stored in an HttpOnly cookie, so the existing frontend service and hook can continue working. The server will verify the signature, expiry, issuer, and audience using [`jsonwebtoken`](https://github.com/auth0/node-jsonwebtoken). Roles will always come from MongoDB.

The PO endpoints will enforce:

| Endpoint | Server rule |
|---|---|
| `POST /api/purchase-orders` | Creator creates their own DRAFT |
| `GET /api/purchase-orders` | Creators see their own POs; Approvers also see SUBMITTED POs |
| `GET /api/purchase-orders/:id` | Same visibility rules; inaccessible PO returns `404` |
| `PATCH /api/purchase-orders/:id` | Owner with Creator role; DRAFT or REJECTED only |
| `POST /api/purchase-orders/:id/submit` | Owner with Creator role; DRAFT or REJECTED only |
| `POST /api/purchase-orders/:id/approve` | Approver, not the creator, SUBMITTED only |
| `POST /api/purchase-orders/:id/reject` | Same as approval, plus a non-empty reason |

For `lead1`, visibility combines both roles, but self-approval and self-rejection remain forbidden.

### 1. Replace session configuration with JWT configuration

Delete `backend/src/config/session.js`.

Create **`backend/src/config/jwt.js`**:

```js
import jwt from 'jsonwebtoken';

export const AUTH_COOKIE_NAME = 'po.access';
export const TOKEN_LIFETIME_SECONDS = 60 * 60;

const issuer = 'pep-brands-api';
const audience = 'pep-brands-web';

export function getJwtSecret() {
  const secret = process.env.JWT_SECRET;

  if (!secret || Buffer.byteLength(secret, 'utf8') < 32) {
    throw new Error('JWT_SECRET must contain at least 32 bytes.');
  }

  return secret;
}

export function getCookieOptions() {
  const production = process.env.NODE_ENV === 'production';
  const sameSite = process.env.AUTH_COOKIE_SAME_SITE || 'lax';

  if (!['lax', 'strict', 'none'].includes(sameSite)) {
    throw new Error('Invalid AUTH_COOKIE_SAME_SITE.');
  }

  if (sameSite === 'none' && !production) {
    throw new Error('Cross-site cookies require production HTTPS.');
  }

  return {
    httpOnly: true,
    secure: production,
    sameSite,
    path: '/',
  };
}

export function signAccessToken(user) {
  return jwt.sign(
    { tokenVersion: user.tokenVersion },
    getJwtSecret(),
    {
      algorithm: 'HS256',
      subject: String(user._id),
      issuer,
      audience,
      expiresIn: TOKEN_LIFETIME_SECONDS,
    },
  );
}

export function verifyAccessToken(token) {
  return jwt.verify(token, getJwtSecret(), {
    algorithms: ['HS256'],
    issuer,
    audience,
    maxAge: TOKEN_LIFETIME_SECONDS,
  });
}
```

### 2. Support JWT invalidation on logout

Add this field to **`backend/src/models/User.js`**:

```js
tokenVersion: {
  type: Number,
  default: 0,
  min: 0,
  validate: {
    validator: Number.isSafeInteger,
    message: 'Token version must be an integer.',
  },
},
```

Logout will increment this value, invalidating that user’s existing JWTs across devices.

### 3. Update authentication middleware

Replace **`backend/src/middleware/authMiddleware.js`**:

```js
import mongoose from 'mongoose';
import rateLimit from 'express-rate-limit';
import User from '../models/User.js';
import {
  AUTH_COOKIE_NAME,
  getCookieOptions,
  verifyAccessToken,
} from '../config/jwt.js';

export function verifyOrigin(req, res, next) {
  const allowedOrigin =
    process.env.FRONTEND_URL || 'http://localhost:5173';

  if (
    !['GET', 'HEAD', 'OPTIONS'].includes(req.method) &&
    req.get('origin') !== allowedOrigin
  ) {
    return res.status(403).json({
      message: 'Request origin is not allowed.',
    });
  }

  next();
}

export const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: {
    message: 'Too many login attempts. Please try again later.',
  },
});

export async function requireAuth(req, res, next) {
  const token = req.cookies?.[AUTH_COOKIE_NAME];
  let payload;

  try {
    if (!token) throw new Error('Missing token');

    payload = verifyAccessToken(token);

    if (
      typeof payload !== 'object' ||
      !mongoose.isObjectIdOrHexString(payload.sub) ||
      !Number.isSafeInteger(payload.tokenVersion) ||
      !Number.isInteger(payload.exp)
    ) {
      throw new Error('Invalid token payload');
    }
  } catch {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
    return res.status(401).json({ message: 'Please log in.' });
  }

  // Database failures reach the error handler rather than becoming 401s.
  const user = await User.findById(payload.sub);

  if (!user || user.tokenVersion !== payload.tokenVersion) {
    res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
    return res.status(401).json({ message: 'Please log in.' });
  }

  req.user = user;
  next();
}

export function requireRole(role) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Please log in.' });
    }

    if (!req.user.roles.includes(role)) {
      return res.status(403).json({ message: 'Permission denied.' });
    }

    next();
  };
}
```

### 4. Update the authentication controller

Replace **`backend/src/controllers/authController.js`**:

```js
import bcrypt from 'bcryptjs';
import User from '../models/User.js';
import {
  AUTH_COOKIE_NAME,
  TOKEN_LIFETIME_SECONDS,
  getCookieOptions,
  signAccessToken,
} from '../config/jwt.js';

const dummyHash = await bcrypt.hash('unused-comparison-password', 12);

function publicUser(user) {
  return {
    id: String(user._id),
    username: user.username,
    roles: [...user.roles],
  };
}

export async function login(req, res) {
  const { username, password } = req.body ?? {};

  if (
    typeof username !== 'string' ||
    !username.trim() ||
    username.length > 100 ||
    typeof password !== 'string' ||
    !password ||
    Buffer.byteLength(password, 'utf8') > 72
  ) {
    return res.status(400).json({
      message: 'Enter a valid username and password.',
    });
  }

  const user = await User.findOne({
    username: username.trim().toLowerCase(),
  }).select('+passwordHash');

  const matches = await bcrypt.compare(
    password,
    user?.passwordHash ?? dummyHash,
  );

  if (!user || !matches) {
    return res.status(401).json({
      message: 'Invalid username or password.',
    });
  }

  const token = signAccessToken(user);

  res.cookie(AUTH_COOKIE_NAME, token, {
    ...getCookieOptions(),
    maxAge: TOKEN_LIFETIME_SECONDS * 1000,
  });

  res.json({ user: publicUser(user) });
}

export function getCurrentUser(req, res) {
  res.json({ user: publicUser(req.user) });
}

export async function logout(req, res) {
  await User.updateOne(
    { _id: req.user._id },
    { $inc: { tokenVersion: 1 } },
  );

  res.clearCookie(AUTH_COOKIE_NAME, getCookieOptions());
  res.sendStatus(204);
}
```

In **`backend/src/routes/authRoutes.js`**, protect logout too:

```diff
-router.post('/logout', logout);
+router.post('/logout', requireAuth, logout);
```

### 5. Add PO workflow services

Create **`backend/src/services/purchaseOrderService.js`**.

This contains ownership checks, editable-field allowlists, validation, and atomic workflow changes. Status changes and their history entries are written together in one document update. Conditional updates prevent concurrent decisions from both succeeding, following [Mongoose’s atomic update guidance](https://mongoosejs.com/docs/tutorials/findoneandupdate.html).

```js
import mongoose from 'mongoose';
import PurchaseOrder from '../models/PurchaseOrder.js';

const editableFields = [
  'poNumber',
  'poDate',
  'vendorName',
  'lineItems',
  'documentTotalPaise',
];

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  throw error;
}

function hasRole(user, role) {
  return user.roles.includes(role);
}

function assertRole(user, role) {
  if (!hasRole(user, role)) fail(403, 'Permission denied.');
}

function assertId(id) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(404, 'Purchase order not found.');
  }
}

function assertOwner(po, user) {
  assertRole(user, 'CREATOR');

  if (String(po.creator) !== String(user._id)) {
    fail(404, 'Purchase order not found.');
  }
}

function assertEditable(po) {
  if (!['DRAFT', 'REJECTED'].includes(po.status)) {
    fail(409, 'Only draft or rejected purchase orders can be changed.');
  }
}

function assertObject(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    fail(400, 'A JSON object is required.');
  }
}

function pickFields(body, allowedFields) {
  assertObject(body);

  const unknown = Object.keys(body).filter(
    (field) => !allowedFields.includes(field),
  );

  if (unknown.length) {
    fail(400, 'The request contains unsupported fields.');
  }

  return Object.fromEntries(
    allowedFields
      .filter((field) => Object.hasOwn(body, field))
      .map((field) => [field, body[field]]),
  );
}

function cleanLineItems(items) {
  if (!Array.isArray(items)) {
    fail(400, 'Line items must be an array.');
  }

  return items.map((item) => pickFields(item, [
    'sku',
    'description',
    'quantity',
    'unitPricePaise',
    'lineTotalPaise',
  ]));
}

function cleanContent(body) {
  const content = pickFields(body, editableFields);

  if (Object.hasOwn(content, 'lineItems')) {
    content.lineItems = cleanLineItems(content.lineItems);
  }

  return content;
}

export function visibilityFilter(user) {
  const filters = [];

  if (hasRole(user, 'CREATOR')) {
    filters.push({ creator: user._id });
  }

  if (hasRole(user, 'APPROVER')) {
    filters.push({ status: 'SUBMITTED' });
  }

  if (!filters.length) fail(403, 'Permission denied.');

  return filters.length === 1 ? filters[0] : { $or: filters };
}

export async function listPurchaseOrders(user) {
  return PurchaseOrder.find(visibilityFilter(user))
    .sort({ createdAt: -1 });
}

export async function getPurchaseOrder(id, user) {
  assertId(id);

  const po = await PurchaseOrder.findOne({
    _id: id,
    ...visibilityFilter(user),
  });

  if (!po) fail(404, 'Purchase order not found.');

  return po;
}

export async function createPurchaseOrder(body, user) {
  assertRole(user, 'CREATOR');

  const input = pickFields(body, [
    ...editableFields,
    'extractionMethod',
    'originalPdf',
  ]);

  if (Object.hasOwn(input, 'lineItems')) {
    input.lineItems = cleanLineItems(input.lineItems);
  }

  if (Object.hasOwn(input, 'originalPdf')) {
    input.originalPdf = pickFields(input.originalPdf, [
      'bucket',
      'path',
      'filename',
    ]);
  }

  return PurchaseOrder.create({
    ...input,
    creator: user._id,
    status: 'DRAFT',
    actionHistory: [],
  });
}

async function getOwnedPurchaseOrder(id, user) {
  assertRole(user, 'CREATOR');
  assertId(id);

  const po = await PurchaseOrder.findOne({
    _id: id,
    creator: user._id,
  });

  if (!po) fail(404, 'Purchase order not found.');

  assertOwner(po, user);
  return po;
}

export async function editPurchaseOrder(id, body, user) {
  const po = await getOwnedPurchaseOrder(id, user);
  assertEditable(po);

  const content = cleanContent(body);

  if (!Object.keys(content).length) {
    fail(400, 'Provide at least one editable field.');
  }

  po.set(content);
  await po.validate();

  const validated = po.toObject();
  const changes = Object.fromEntries(
    Object.keys(content).map((field) => [field, validated[field]]),
  );

  const updated = await PurchaseOrder.findOneAndUpdate(
    {
      _id: po._id,
      creator: user._id,
      status: po.status,
      __v: po.__v,
    },
    {
      $set: changes,
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }

  return updated;
}

function checkTotals(po) {
  if (!po.lineItems.length) {
    return ['Line items not checked'];
  }

  let total = 0;

  for (const item of po.lineItems) {
    const calculated = item.quantity * item.unitPricePaise;

    if (
      !Number.isFinite(calculated) ||
      calculated > Number.MAX_SAFE_INTEGER
    ) {
      fail(400, 'A line item amount exceeds the supported range.');
    }

    if (Math.abs(calculated - item.lineTotalPaise) > 100) {
      fail(400, `Line total does not match quantity × price for ${item.sku}.`);
    }

    total += item.lineTotalPaise;

    if (!Number.isSafeInteger(total)) {
      fail(400, 'The purchase order total exceeds the supported range.');
    }
  }

  if (Math.abs(total - po.documentTotalPaise) > 100) {
    fail(400, 'Line totals do not match the purchase order total.');
  }

  return [];
}

export async function submitPurchaseOrder(id, user) {
  const po = await getOwnedPurchaseOrder(id, user);
  assertEditable(po);

  await po.validate();
  const warnings = checkTotals(po);

  const updated = await PurchaseOrder.findOneAndUpdate(
    {
      _id: po._id,
      creator: user._id,
      status: po.status,
      __v: po.__v,
    },
    {
      $set: { status: 'SUBMITTED' },
      $push: {
        actionHistory: {
          actor: user._id,
          action: po.status === 'REJECTED' ? 'RESUBMIT' : 'SUBMIT',
          at: new Date(),
        },
      },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }

  return { purchaseOrder: updated, warnings };
}

export async function decidePurchaseOrder(id, body, user, decision) {
  assertRole(user, 'APPROVER');
  assertId(id);

  if (!['APPROVED', 'REJECTED'].includes(decision)) {
    fail(400, 'Invalid decision.');
  }

  const input = pickFields(body, ['remark']);
  let remark;

  if (Object.hasOwn(input, 'remark')) {
    if (typeof input.remark !== 'string') {
      fail(400, 'Remark must be text.');
    }
    remark = input.remark.trim();
  }

  if (decision === 'REJECTED' && !remark) {
    fail(400, 'A rejection reason is required.');
  }

  const po = await PurchaseOrder.findById(id);

  if (!po) fail(404, 'Purchase order not found.');

  if (String(po.creator) === String(user._id)) {
    fail(403, 'You cannot approve or reject your own purchase order.');
  }

  if (po.status !== 'SUBMITTED') {
    fail(409, 'Only submitted purchase orders can be decided.');
  }

  const updated = await PurchaseOrder.findOneAndUpdate(
    {
      _id: po._id,
      creator: { $ne: user._id },
      status: 'SUBMITTED',
      __v: po.__v,
    },
    {
      $set: { status: decision },
      $push: {
        actionHistory: {
          actor: user._id,
          action: decision === 'APPROVED' ? 'APPROVE' : 'REJECT',
          at: new Date(),
          ...(remark ? { remark } : {}),
        },
      },
      $inc: { __v: 1 },
    },
    { returnDocument: 'after', runValidators: true },
  );

  if (!updated) {
    fail(409, 'This purchase order changed. Refresh and try again.');
  }

  return updated;
}
```

The existing PO schema continues validating required fields, positive quantities/prices, dates, and integer paise. The existing database unique index prevents duplicate PO numbers.

### 6. Add thin PO controllers and routes

Create **`backend/src/controllers/purchaseOrderController.js`**:

```js
import * as service from '../services/purchaseOrderService.js';

export async function listPurchaseOrders(req, res) {
  const purchaseOrders = await service.listPurchaseOrders(req.user);
  res.json({ purchaseOrders });
}

export async function getPurchaseOrder(req, res) {
  const purchaseOrder = await service.getPurchaseOrder(
    req.params.id,
    req.user,
  );
  res.json({ purchaseOrder });
}

export async function createPurchaseOrder(req, res) {
  const purchaseOrder = await service.createPurchaseOrder(
    req.body,
    req.user,
  );
  res.status(201).json({ purchaseOrder });
}

export async function editPurchaseOrder(req, res) {
  const purchaseOrder = await service.editPurchaseOrder(
    req.params.id,
    req.body,
    req.user,
  );
  res.json({ purchaseOrder });
}

export async function submitPurchaseOrder(req, res) {
  const result = await service.submitPurchaseOrder(
    req.params.id,
    req.user,
  );
  res.json(result);
}

export async function approvePurchaseOrder(req, res) {
  const purchaseOrder = await service.decidePurchaseOrder(
    req.params.id,
    req.body ?? {},
    req.user,
    'APPROVED',
  );
  res.json({ purchaseOrder });
}

export async function rejectPurchaseOrder(req, res) {
  const purchaseOrder = await service.decidePurchaseOrder(
    req.params.id,
    req.body ?? {},
    req.user,
    'REJECTED',
  );
  res.json({ purchaseOrder });
}
```

Create **`backend/src/routes/purchaseOrderRoutes.js`**:

```js
import { Router } from 'express';
import {
  requireAuth,
  requireRole,
} from '../middleware/authMiddleware.js';
import {
  listPurchaseOrders,
  getPurchaseOrder,
  createPurchaseOrder,
  editPurchaseOrder,
  submitPurchaseOrder,
  approvePurchaseOrder,
  rejectPurchaseOrder,
} from '../controllers/purchaseOrderController.js';

const router = Router();

router.use(requireAuth);

router.get('/', listPurchaseOrders);
router.get('/:id', getPurchaseOrder);

router.post(
  '/',
  requireRole('CREATOR'),
  createPurchaseOrder,
);

router.patch(
  '/:id',
  requireRole('CREATOR'),
  editPurchaseOrder,
);

router.post(
  '/:id/submit',
  requireRole('CREATOR'),
  submitPurchaseOrder,
);

router.post(
  '/:id/approve',
  requireRole('APPROVER'),
  approvePurchaseOrder,
);

router.post(
  '/:id/reject',
  requireRole('APPROVER'),
  rejectPurchaseOrder,
);

export default router;
```

There are no endpoints to edit/delete history, change ownership, directly set status, or delete an approved PO. History is returned with each accessible PO.

### 7. Wire JWT and PO routes into the app

In **`backend/src/app.js`**, add:

```js
import cookieParser from 'cookie-parser';
import purchaseOrderRoutes from './routes/purchaseOrderRoutes.js';
```

Remove `sessionMiddleware` from `createApp`’s parameters.

Replace the existing `if (sessionMiddleware) { ... }` block with:

```js
app.use('/api', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
});

app.use('/api', cookieParser());

// Authenticate protected requests before checking write origins.
// Requests without a valid JWT therefore receive 401.
app.use('/api', (req, res, next) => {
  const publicAuthRoute =
    req.method === 'POST' && req.path === '/auth/login';

  if (publicAuthRoute) return next();

  return requireAuth(req, res, next);
});

app.use('/api', verifyOrigin);

app.use('/api/auth', authRoutes);
app.use('/api/purchase-orders', purchaseOrderRoutes);
```

Update the middleware import:

```js
import {
  requireAuth,
  verifyOrigin,
} from './middleware/authMiddleware.js';
```

To avoid checking authentication twice, remove `requireAuth` from `authRoutes.js` and `purchaseOrderRoutes.js` once it is applied centrally:

```js
// authRoutes.js
router.post('/login', loginLimiter, login);
router.get('/me', getCurrentUser);
router.post('/logout', logout);
```

```js
// purchaseOrderRoutes.js
// Remove router.use(requireAuth).
// Keep requireRole on the write routes.
```

Replace the error handler so expected failures preserve their HTTP status:

```js
app.use((error, _req, res, _next) => {
  console.error(JSON.stringify({
    timestamp: new Date().toISOString(),
    message: 'Request failed',
    errorType: error.name,
  }));

  if (error.code === 11000) {
    return res.status(409).json({
      message: 'That purchase order number already exists.',
    });
  }

  if (error.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Please correct the invalid fields.',
      fields: Object.keys(error.errors),
    });
  }

  if (error.expose) {
    return res.status(error.status).json({ message: error.message });
  }

  if (error.status === 400) {
    return res.status(400).json({ message: 'Invalid request.' });
  }

  res.status(500).json({
    message: 'Something went wrong. Please try again.',
  });
});
```

In **`backend/src/server.js`**:

```diff
-import { createSessionMiddleware } from './config/session.js';
+import { getJwtSecret, getCookieOptions } from './config/jwt.js';
+import User from './models/User.js';
+import PurchaseOrder from './models/PurchaseOrder.js';
```

Replace the session-secret check with:

```js
getJwtSecret();
getCookieOptions();
```

Replace session middleware creation and app startup with:

```js
// Ensure unique indexes exist before accepting requests.
await Promise.all([User.init(), PurchaseOrder.init()]);

createApp().listen(port, () => {
  console.log(JSON.stringify({
    timestamp: new Date().toISOString(),
    message: `Server listening on port ${port}`,
  }));
});
```

Change the startup failure message to:

```js
message: 'Backend startup failed. Check database and JWT configuration.',
```

### 8. Dependencies and environment examples

In **`backend/package.json`**:

```diff
- "express-session": "^1.18.2",
- "connect-mongo": "^5.1.0",
+ "jsonwebtoken": "^9.0.2",
+ "cookie-parser": "^1.4.7",
```

Installation will update the lockfile.

In **`backend/.env.example`**:

```diff
-SESSION_SECRET=
-SESSION_COOKIE_SAME_SITE=
+JWT_SECRET=
+AUTH_COOKIE_SAME_SITE=
```

The existing frontend `credentials: 'include'` requests will send the JWT cookie automatically, so **no frontend files need changing for this migration**.

### Verification after approval

I’ll verify valid/expired/tampered JWTs, logout invalidation, both Creator accounts’ isolation, Approver restrictions, `lead1` self-decision prevention, invalid transitions, rejection reasons, resubmission, locked editing, and history preservation. Checks will also cover concurrent decision conflicts and server-side submit validation.

The PO dashboard and PDF upload UI remain subsequent work; this change implements their backend endpoints.

**Do you approve this JWT migration and Section 3 backend implementation, including dependency changes and removal of `session.js`?**

> yes

>
> JWT authentication and the PO endpoints are in place, and the health tests pass. I’m now testing creator isolation, `lead1` self-decision prevention, edit locks, rejection/resubmission, and decision conflicts using mocked database operations. Live MongoDB verification will remain outstanding.
>
> </details>

Implemented JWT login and all Section 3 server rules:

- Role and ownership checks.
- Self-approval/rejection prevention.
- Edit locks and valid status transitions.
- Required rejection reasons and resubmission.
- Append-only history through the API.
- Atomic decision updates.
- JWT expiry verification and logout invalidation.

Verified **64 HTTP checks using mocked database operations**, plus all three health tests. Live MongoDB verification remains outstanding.

Your `.env` is unchanged. Add `JWT_SECRET` (at least 32 random bytes); it replaces `SESSION_SECRET`.

> ive added the jwt secret ...check if everything works fine till now

>
> The frontend build and all three health-route tests pass. The MongoDB check is taking longer than expected, so I’m checking whether network restrictions are preventing the connection.
>
> >
> MongoDB is reachable outside the sandbox, and the JWT configuration is valid. I found a blocker: none of the four test users exists in the configured database. The purchase-order collection also doesn’t exist yet, so I couldn’t verify its unique index. Login can’t succeed until the users are seeded.
>
> </details>

The code checks pass, but login setup is incomplete.

- JWT secret and cookie configuration: valid.
- MongoDB connection and real `/health`: **200 OK**.
- Protected PO endpoint without login: **401**, as expected.
- Backend tests and frontend build: passed.
- Database: empty; all four test users are missing.
- All four `SEED_*_PASSWORD` values are missing or fail the seed requirements.

Set those passwords in `backend/.env` to at least 12 characters and at most 72 UTF-8 bytes. Then run:

```powershell
cd backend
npm.cmd run seed
```

The seed creates the four users and database indexes. No source files or database records were changed during verification. Successful login and live PO workflows still need checking after seeding.

> done, lets move forward, now add PDF upload to cloud storage and digital PDF text reading from Section 5 of the PDF

>
> The main change is to make the server own the uploaded file metadata: PO creation will accept an upload ID, rather than a client-supplied storage path. That prevents a creator from attaching another user’s PDF. I’ll also return field-level validation results with the extracted data so the review form can highlight errors.
</details>

I’ll add this as a backend change first, keeping routes thin and putting upload/storage logic in services. **No files have changed yet.**

The flow will be:

```text
Upload PDF → validate file → read text → store privately in Supabase
           → return extracted fields and validation results
           → creator reviews → save as DRAFT
```

Saving will use a server-issued `uploadId`. Clients won’t supply storage paths or extraction methods.

I’ll use [Multer](https://expressjs.com/en/resources/middleware/multer/) for the 5 MB upload limit, [`pdf-parse`](https://github.com/mehmet-kozan/pdf-parse) for text-layer extraction, and [Supabase signed URLs](https://supabase.com/docs/reference/javascript/storage-from-createsignedurl) to reopen private PDFs. OCR remains optional; unreadable PDFs will return blank fields for manual entry.

### 1. New upload middleware

**`backend/src/middleware/uploadMiddleware.js`**

```js
import multer from 'multer';

export const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 1,
    fields: 0,
    parts: 1,
  },
  fileFilter(_req, file, callback) {
    if (file.mimetype !== 'application/pdf') {
      const error = new Error('Please upload a PDF file.');
      error.status = 400;
      error.expose = true;
      return callback(error);
    }

    callback(null, true);
  },
}).single('file');
```

The service will also check the PDF signature and parse the document, rather than trusting its MIME type alone.

### 2. Digital PDF parser

**`backend/src/services/pdfParserService.js`**

This handles the sample label/date/currency variations and wrapped descriptions. Money is converted directly to integer paise.

```js
import { PDFParse } from 'pdf-parse';

export function parseMoney(value) {
  const match = String(value).trim().match(
    /^(?:₹|Rs\.?|INR)?\s*([\d,]+)(?:\.(\d{1,2}))?$/i,
  );

  if (!match) return null;

  const whole = match[1].replaceAll(',', '');
  const fraction = (match[2] || '').padEnd(2, '0');
  const paise = BigInt(whole) * 100n + BigInt(fraction);

  if (paise > BigInt(Number.MAX_SAFE_INTEGER)) return null;

  return Number(paise);
}

export function parseDate(value) {
  if (!value) return '';

  const months = {
    jan: 1, feb: 2, mar: 3, apr: 4,
    may: 5, jun: 6, jul: 7, aug: 8,
    sep: 9, oct: 10, nov: 11, dec: 12,
  };

  let day;
  let month;
  let year;

  const numeric = value.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  const named = value.match(/^(\d{1,2})\s+([A-Za-z]{3,9})\s+(\d{4})$/);

  if (numeric) {
    [, day, month, year] = numeric;
  } else if (named) {
    day = named[1];
    month = months[named[2].slice(0, 3).toLowerCase()];
    year = named[3];
  } else {
    return '';
  }

  if (!month) return '';

  const iso = [
    year,
    String(month).padStart(2, '0'),
    String(day).padStart(2, '0'),
  ].join('-');

  const date = new Date(`${iso}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso
    ? iso
    : '';
}

const amount = String.raw`(?:₹\s*|Rs\.?\s*|INR\s*)?\d[\d,]*(?:\.\d{1,2})?`;

const rowPattern = new RegExp(
  String.raw`^(?:\d+\.?\s+)?([A-Z0-9]+[-/][A-Z0-9/-]+)\s+(.+?)\s+(\d[\d,]*(?:\.\d+)?)\s+(${amount})\s+(${amount})$`,
  'i',
);

function emptyFields() {
  return {
    poNumber: '',
    poDate: '',
    vendorName: '',
    lineItems: [],
    documentTotalPaise: null,
  };
}

export function parsePurchaseOrderText(rawText) {
  const text = rawText
    .replaceAll('\r', '')
    .replaceAll('\u00a0', ' ');

  const poMatch = text.match(
    /(?:Purchase\s+Order\s+No\.?|PO\s+Number|Order\s+No\.?|P\.?\s*O\.?\s*#)\s*:?\s*([A-Z0-9][A-Z0-9/-]*)/i,
  );

  const dateMatch = text.match(
    /(?:PO\s+Date|Order\s+Date)\s*:?\s*(\d{1,2}[-/.]\d{1,2}[-/.]\d{4}|\d{1,2}\s+[A-Za-z]{3,9}\s+\d{4})/i,
  );

  const vendorMatch = text.match(
    /(?:Vendor(?:\s+Name)?)\s*:\s*([^\n]+)/i,
  );

  const totalMatch = text.match(new RegExp(
    String.raw`(?:PO\s+TOTAL|Grand\s+Total)\s*:?\s*(${amount})`,
    'i',
  ));

  const labelCount = [
    poMatch,
    dateMatch,
    vendorMatch,
    totalMatch,
  ].filter(Boolean).length;

  const nonWhitespace = text.replace(/\s/g, '');
  const readableCharacters =
    (nonWhitespace.match(/[A-Za-z0-9.,:/#()₹-]/g) || []).length;

  const readableRatio = nonWhitespace.length
    ? readableCharacters / nonWhitespace.length
    : 0;

  if (labelCount < 2 || readableRatio < 0.6) {
    return {
      fields: emptyFields(),
      extractionMethod: 'manual',
      warnings: [
        'This PDF cannot be read automatically. Enter the details manually.',
      ],
    };
  }

  const lineItems = [];
  let inTable = false;

  for (const rawLine of text.split('\n')) {
    const line = rawLine.replace(/\s+/g, ' ').trim();

    if (!line) continue;

    if (/\bSKU\b.*\bDescription\b/i.test(line)) {
      inTable = true;
      continue;
    }

    if (/^(?:PO\s+TOTAL|Grand\s+Total|Terms:|Authorised)/i.test(line)) {
      inTable = false;
      continue;
    }

    if (!inTable || /^--\s*\d/.test(line)) continue;

    const row = line.match(rowPattern);

    if (row) {
      lineItems.push({
        sku: row[1],
        description: row[2],
        quantity: Number(row[3].replaceAll(',', '')),
        unitPricePaise: parseMoney(row[4]),
        lineTotalPaise: parseMoney(row[5]),
      });
    } else if (
      lineItems.length &&
      !/^[\s_=|-]+$/.test(line)
    ) {
      lineItems.at(-1).description += ` ${line}`;
    }
  }

  return {
    fields: {
      poNumber: poMatch?.[1]?.toUpperCase() || '',
      poDate: parseDate(dateMatch?.[1]),
      vendorName: vendorMatch?.[1]?.trim() || '',
      lineItems,
      documentTotalPaise: totalMatch
        ? parseMoney(totalMatch[1])
        : null,
    },
    extractionMethod: 'text_layer',
    warnings: lineItems.length
      ? []
      : ['Line items not checked'],
  };
}

export async function readPurchaseOrderPdf(buffer) {
  if (buffer.subarray(0, 5).toString('ascii') !== '%PDF-') {
    const error = new Error('The uploaded file is not a valid PDF.');
    error.status = 400;
    error.expose = true;
    throw error;
  }

  const parser = new PDFParse({
    data: new Uint8Array(buffer),
    isEvalSupported: false,
  });

  try {
    const result = await parser.getText();
    return parsePurchaseOrderText(result.text);
  } catch {
    const error = new Error(
      'The PDF could not be opened. Check that it is valid and not password-protected.',
    );
    error.status = 400;
    error.expose = true;
    throw error;
  } finally {
    await parser.destroy();
  }
}
```

### 3. Store upload ownership separately

**`backend/src/models/PdfUpload.js`**

This records who uploaded the PDF before the completed review becomes a PO.

```js
import mongoose from 'mongoose';

const pdfUploadSchema = new mongoose.Schema(
  {
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      immutable: true,
      index: true,
    },
    originalPdf: {
      bucket: { type: String, required: true },
      path: { type: String, required: true },
      filename: { type: String, required: true },
    },
    extractionMethod: {
      type: String,
      enum: ['text_layer', 'manual'],
      required: true,
    },
  },
  { timestamps: true },
);

export default mongoose.model('PdfUpload', pdfUploadSchema);
```

### 4. Storage and extraction service

**`backend/src/services/pdfUploadService.js`**

Failed database saves trigger cleanup of the newly uploaded object.

```js
import { randomUUID } from 'node:crypto';
import mongoose from 'mongoose';
import PdfUpload from '../models/PdfUpload.js';
import PurchaseOrder from '../models/PurchaseOrder.js';
import { getPdfBucket } from '../config/storage.js';
import { readPurchaseOrderPdf } from './pdfParserService.js';
import {
  checkTotals,
  getPurchaseOrder,
} from './purchaseOrderService.js';

function fail(status, message) {
  const error = new Error(message);
  error.status = status;
  error.expose = true;
  throw error;
}

export async function uploadPurchaseOrderPdf(file, user) {
  if (!file) fail(400, 'Please select one PDF file.');

  const extraction = await readPurchaseOrderPdf(file.buffer);

  if (
    extraction.fields.poNumber &&
    await PurchaseOrder.exists({
      poNumber: extraction.fields.poNumber,
    })
  ) {
    fail(409, 'That purchase order number already exists.');
  }

  const bucketName = process.env.SUPABASE_STORAGE_BUCKET;
  const bucket = getPdfBucket();
  const path = `${user._id}/${randomUUID()}.pdf`;

  const filename = file.originalname
    .replace(/[/\\\u0000-\u001f]/g, '_')
    .slice(-180);

  const originalPdf = {
    bucket: bucketName,
    path,
    filename,
  };

  // Validate extracted fields without saving an incomplete PO.
  const draft = new PurchaseOrder({
    ...extraction.fields,
    creator: user._id,
    extractionMethod: extraction.extractionMethod,
    originalPdf,
  });

  const errors = {};

  try {
    await draft.validate();
  } catch (error) {
    if (error.name !== 'ValidationError') throw error;

    for (const [field, issue] of Object.entries(error.errors)) {
      errors[field] = issue.message;
    }
  }

  if (!Object.keys(errors).length) {
    try {
      checkTotals(draft);
    } catch (error) {
      if (!error.expose) throw error;
      errors.totals = error.message;
    }
  }

  const { error: uploadError } = await bucket.upload(
    path,
    file.buffer,
    {
      contentType: 'application/pdf',
      upsert: false,
    },
  );

  if (uploadError) {
    fail(503, 'PDF storage is unavailable. Please try again.');
  }

  let upload;

  try {
    upload = await PdfUpload.create({
      owner: user._id,
      originalPdf,
      extractionMethod: extraction.extractionMethod,
    });
  } catch (error) {
    try {
      const { error: cleanupError } = await bucket.remove([path]);
      if (cleanupError) throw cleanupError;
    } catch {
      console.error(JSON.stringify({
        timestamp: new Date().toISOString(),
        message: 'Could not clean up an unsuccessful PDF upload.',
      }));
    }

    throw error;
  }

  return {
    uploadId: String(upload._id),
    ...extraction,
    validation: {
      valid: Object.keys(errors).length === 0,
      errors,
    },
  };
}

async function signedUrl(originalPdf) {
  if (
    originalPdf.bucket !== process.env.SUPABASE_STORAGE_BUCKET
  ) {
    fail(503, 'PDF storage configuration has changed.');
  }

  const { data, error } = await getPdfBucket().createSignedUrl(
    originalPdf.path,
    60,
  );

  if (error) {
    fail(503, 'The original PDF is unavailable. Please try again.');
  }

  return { url: data.signedUrl, expiresIn: 60 };
}

export async function getUploadedPdfUrl(id, user) {
  if (!mongoose.isObjectIdOrHexString(id)) {
    fail(404, 'Upload not found.');
  }

  const upload = await PdfUpload.findOne({
    _id: id,
    owner: user._id,
  });

  if (!upload) fail(404, 'Upload not found.');

  return signedUrl(upload.originalPdf);
}

export async function getPurchaseOrderPdfUrl(id, user) {
  const po = await getPurchaseOrder(id, user);
  return signedUrl(po.originalPdf);
}
```

### 5. Controllers and upload routes

**`backend/src/controllers/pdfUploadController.js`**

```js
import * as service from '../services/pdfUploadService.js';

export async function uploadPdf(req, res) {
  const result = await service.uploadPurchaseOrderPdf(
    req.file,
    req.user,
  );

  res.status(201).json(result);
}

export async function getUploadPdf(req, res) {
  const result = await service.getUploadedPdfUrl(
    req.params.id,
    req.user,
  );

  res.json(result);
}

export async function getPurchaseOrderPdf(req, res) {
  const result = await service.getPurchaseOrderPdfUrl(
    req.params.id,
    req.user,
  );

  res.json(result);
}
```

**`backend/src/routes/pdfUploadRoutes.js`**

```js
import { Router } from 'express';
import { requireRole } from '../middleware/authMiddleware.js';
import { uploadPdf } from '../middleware/uploadMiddleware.js';
import {
  uploadPdf as uploadPdfController,
  getUploadPdf,
} from '../controllers/pdfUploadController.js';

const router = Router();

router.use(requireRole('CREATOR'));

router.post('/', uploadPdf, uploadPdfController);
router.get('/:id/pdf', getUploadPdf);

export default router;
```

### 6. Require a genuine upload when creating a PO

In **`backend/src/services/purchaseOrderService.js`**, add:

```js
import PdfUpload from '../models/PdfUpload.js';
```

Replace `createPurchaseOrder`:

```js
export async function createPurchaseOrder(body, user) {
  assertRole(user, 'CREATOR');

  const input = pickFields(body, [
    ...editableFields,
    'uploadId',
  ]);

  if (!mongoose.isObjectIdOrHexString(input.uploadId)) {
    fail(400, 'A valid upload ID is required.');
  }

  const upload = await PdfUpload.findOne({
    _id: input.uploadId,
    owner: user._id,
  });

  if (!upload) fail(404, 'Upload not found.');

  const { uploadId, ...content } = input;

  if (Object.hasOwn(content, 'lineItems')) {
    content.lineItems = cleanLineItems(content.lineItems);
  }

  return PurchaseOrder.create({
    ...content,
    creator: user._id,
    status: 'DRAFT',
    actionHistory: [],
    extractionMethod: upload.extractionMethod,
    originalPdf: {
      bucket: upload.originalPdf.bucket,
      path: upload.originalPdf.path,
      filename: upload.originalPdf.filename,
    },
  });
}
```

Also export the existing totals checker so extraction and submission use the same checks:

```diff
-function checkTotals(po) {
+export function checkTotals(po) {
```

In **`backend/src/models/PurchaseOrder.js`**, add a unique index to prevent attaching the same upload to multiple POs:

```js
purchaseOrderSchema.index(
  { 'originalPdf.bucket': 1, 'originalPdf.path': 1 },
  { unique: true },
);
```

### 7. Register endpoints and upload errors

In **`backend/src/app.js`**, add:

```js
import pdfUploadRoutes from './routes/pdfUploadRoutes.js';
```

After the existing authentication routes:

```js
app.use('/api/uploads', pdfUploadRoutes);
```

At the start of the existing error handler’s response logic:

```js
if (error.name === 'MulterError') {
  const tooLarge = error.code === 'LIMIT_FILE_SIZE';

  return res.status(tooLarge ? 413 : 400).json({
    message: tooLarge
      ? 'PDF files must be 5 MB or smaller.'
      : 'Upload exactly one PDF using the file field.',
  });
}
```

Replace its duplicate-key response:

```js
if (error.code === 11000) {
  return res.status(409).json({
    message: error.keyPattern?.poNumber
      ? 'That purchase order number already exists.'
      : 'This PDF is already attached to a purchase order.',
  });
}
```

In **`backend/src/routes/purchaseOrderRoutes.js`**, add:

```js
import {
  getPurchaseOrderPdf,
} from '../controllers/pdfUploadController.js';
```

Register:

```js
router.get('/:id/pdf', getPurchaseOrderPdf);
```

This endpoint uses the same visibility checks as opening the PO.

### 8. Dependencies

Add to **`backend/package.json`**:

```json
"multer": "^2.0.2",
"pdf-parse": "^2.4.5"
```

Installation will update the lockfile. Existing Supabase environment variables are sufficient; the configured bucket should be **private**.

After approval, I’ll implement and test against all four sample PDFs, including the actual five-line total in samples 1/3, sample 2’s mismatch, duplicate detection, wrapped descriptions, and sample 4’s manual fallback. I’ll then present the frontend upload/review component, hook, and service changes separately for approval.

**Approve this backend upload and extraction change?**

> okay

>
> All four samples parsed as expected: samples 1 and 3 returned five line items, sample 2 retained the printed total so the mismatch can be flagged, and sample 4 returned blank fields with a manual-entry message. I’m checking upload limits, file ownership, signed links, and storage-failure cleanup next.
>
> </details>

Implemented backend PDF upload and digital text extraction.

Verified with all four samples:

- Samples 1/3: five line items, including wrapped descriptions.
- Sample 2: total mismatch flagged.
- Sample 4: blank fields with manual-entry guidance.

All three health tests and 22 upload/storage checks passed. Storage checks used mocks; live Supabase upload remains unverified.

Added ownership-protected, short-lived PDF links and server-issued upload IDs. The frontend upload/review UI is next and will be shown for approval before changes.

> i checked the purchase order sevice file and there are two things i would like you to check again and change&#x20;
> in visibilityFilter, an approver can only see SUBMITTED orders. so once approver1 approves or rejects an order, its status changes and approver1 gets a 404 error if they open it again. change it so approvers can also see orders they have already approved or rejected.
> also when someone uploads or edits a duplicate poNumber, mongodb throws a duplicate key error (code 11000), which is not caught here. catch that error and return a 409 status saying "PO number already exists" without showing who created the other order. please fix both of these and you confirm it from your end also

</details>

You’re right about the visibility issue. Duplicate-key errors are already caught globally in `app.js`, but they aren’t translated inside the PO service, and the message differs from what you requested.

**No files changed yet.** Here are the proposed fixes for approval.

In `backend/src/services/purchaseOrderService.js`, approvers will see submitted POs **and POs with their own approval/rejection in the history**. `$elemMatch` ensures the actor and decision belong to the same history entry.

```diff
-  if (hasRole(user, 'APPROVER')) filters.push({ status: 'SUBMITTED' });
+  if (hasRole(user, 'APPROVER')) {
+    filters.push(
+      { status: 'SUBMITTED' },
+      {
+        actionHistory: {
+          $elemMatch: {
+            actor: user._id,
+            action: { $in: ['APPROVE', 'REJECT'] },
+          },
+        },
+      },
+    );
+  }
```

This applies to lists, individual POs, and their PDF links because they share the visibility filter.

I’ll add this helper to the same service:

```js
async function withDuplicateHandling(operation) {
  try {
    return await operation();
  } catch (error) {
    if (error.code === 11000) {
      const pdfConflict =
        error.keyPattern?.['originalPdf.path'] ||
        error.keyValue?.['originalPdf.path'];

      fail(
        409,
        pdfConflict
          ? 'This PDF is already attached to a purchase order.'
          : 'PO number already exists',
      );
    }

    throw error;
  }
}
```

Wrap the database write in `createPurchaseOrder`:

```diff
-  return PurchaseOrder.create({
+  return withDuplicateHandling(() => PurchaseOrder.create({
     ...content,
     creator: user._id,
     status: 'DRAFT',
     actionHistory: [],
     extractionMethod: upload.extractionMethod,
     originalPdf: {
       bucket: upload.originalPdf.bucket,
       path: upload.originalPdf.path,
       filename: upload.originalPdf.filename,
     },
-  });
+  }));
```

Wrap the database write in `editPurchaseOrder`:

```diff
-  const updated = await PurchaseOrder.findOneAndUpdate(
+  const updated = await withDuplicateHandling(() => PurchaseOrder.findOneAndUpdate(
     { _id: po._id, creator: user._id, status: po.status, __v: po.__v },
     { $set: changes, $inc: { __v: 1 } },
     { returnDocument: 'after', runValidators: true },
-  );
+  ));
```

In `backend/src/services/pdfUploadService.js`, standardize the duplicate-upload message:

```diff
-    fail(409, 'That purchase order number already exists.');
+    fail(409, 'PO number already exists');
```

In `backend/src/app.js`, retain a matching fallback for duplicate-key errors:

```js
if (error.code === 11000) {
  const pdfConflict =
    error.keyPattern?.['originalPdf.path'] ||
    error.keyValue?.['originalPdf.path'];

  return res.status(409).json({
    message: pdfConflict
      ? 'This PDF is already attached to a purchase order.'
      : 'PO number already exists',
  });
}
```

After approval, I’ll verify:

- An approver can reopen POs they approved or rejected.
- Another approver cannot access those decided POs without their own history entry.
- Creator isolation and self-decision restrictions still hold.
- Duplicate creation, editing, and upload return `409` with the exact message and no other PO’s details.

**Approve these changes?**

> yes

</details>

Both fixes are applied:

- Approvers can list and reopen POs they previously approved or rejected.
- Duplicate PO numbers during creation, editing, or upload return **409** with **“PO number already exists”**, without exposing another PO’s details.

Verified with **23 mocked-database checks** and all three existing health tests. Creator isolation and self-decision restrictions still pass. Live MongoDB verification wasn’t performed.

> Now build the React login page, dashboard, and Purchase Order review page

</details>

I propose a cream-and-green interface with:

- **Login:** username/password, loading state, and clear errors.
- **Dashboard:** PO list, search/status filters, approval queue, decision history, and PDF upload for Creators.
- **Review:** editable headers and line items, validation highlights, original PDF access, save/submit, approve/reject, and action history.

The review page will lock submitted/approved POs and prevent self-decisions in the UI; the backend remains authoritative.

**No files have changed.** Below is the proposed code for approval. No additional frontend dependencies are needed.

### Shared HTTP service

**New: `frontend/src/services/http.js`**

```js
const API_URL = (
  import.meta.env.VITE_API_URL || 'http://localhost:3000'
).replace(/\/$/, '');

export async function request(path, options = {}) {
  let response;

  try {
    response = await fetch(`${API_URL}/api${path}`, {
      credentials: 'include',
      ...options,
    });
  } catch {
    throw new Error('Unable to reach the server. Please try again.');
  }

  if (response.status === 204) return null;

  let data;

  try {
    data = await response.json();
  } catch {
    throw new Error('Unexpected server response. Please try again.');
  }

  if (!response.ok) {
    const error = new Error(data.message || 'Request failed.');
    error.status = response.status;
    error.fields = data.fields;

    if (response.status === 401 && !path.startsWith('/auth')) {
      window.dispatchEvent(new Event('auth:expired'));
    }

    throw error;
  }

  return data;
}

export function jsonBody(body) {
  return {
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  };
}
```

**Replace: `frontend/src/services/authService.js`**

```js
import { request, jsonBody } from './http.js';

export const authService = {
  async login(username, password) {
    const data = await request('/auth/login', {
      method: 'POST',
      ...jsonBody({ username, password }),
    });
    return data.user;
  },

  async getCurrentUser() {
    const data = await request('/auth/me');
    return data.user;
  },

  logout() {
    return request('/auth/logout', { method: 'POST' });
  },
};
```

**New: `frontend/src/services/purchaseOrderService.js`**

```js
import { request, jsonBody } from './http.js';

const root = '/purchase-orders';
const pathFor = (id) => `${root}/${encodeURIComponent(id)}`;

export const purchaseOrderService = {
  list: () => request(root),

  get: (id) => request(pathFor(id)),

  create: (body) => request(root, {
    method: 'POST',
    ...jsonBody(body),
  }),

  edit: (id, body) => request(pathFor(id), {
    method: 'PATCH',
    ...jsonBody(body),
  }),

  submit: (id) => request(`${pathFor(id)}/submit`, {
    method: 'POST',
  }),

  decide: (id, action, remark) =>
    request(`${pathFor(id)}/${action}`, {
      method: 'POST',
      ...jsonBody(remark ? { remark } : {}),
    }),

  upload(file) {
    const body = new FormData();
    body.append('file', file);

    return request('/uploads', { method: 'POST', body });
  },

  pdf: (id) => request(`${pathFor(id)}/pdf`),

  uploadPdf: (id) =>
    request(`/uploads/${encodeURIComponent(id)}/pdf`),
};
```

### Form conversion and validation

**New: `frontend/src/utils/purchaseOrderForm.js`**

Amounts displayed in rupees are converted to integer paise before requests. MongoDB IDs from line items are excluded from editable request bodies.

```js
export function formatMoney(paise) {
  if (!Number.isSafeInteger(paise)) return '—';

  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
  }).format(paise / 100);
}

export function formatDate(iso) {
  return /^\d{4}-\d{2}-\d{2}$/.test(iso || '')
    ? iso.split('-').reverse().join('-')
    : '—';
}

function moneyInput(paise) {
  return Number.isSafeInteger(paise) ? (paise / 100).toFixed(2) : '';
}

function parseMoney(value) {
  const match = String(value).trim().match(
    /^(?:₹|Rs\.?|INR)?\s*(\d[\d,]*)(?:\.(\d{1,2}))?$/i,
  );

  if (!match) return null;

  const result =
    BigInt(match[1].replaceAll(',', '')) * 100n +
    BigInt((match[2] || '').padEnd(2, '0'));

  return result <= BigInt(Number.MAX_SAFE_INTEGER)
    ? Number(result)
    : null;
}

function parseDate(value) {
  if (!/^\d{2}-\d{2}-\d{4}$/.test(value)) return '';

  const iso = value.split('-').reverse().join('-');
  const date = new Date(`${iso}T00:00:00.000Z`);

  return !Number.isNaN(date.getTime()) &&
    date.toISOString().slice(0, 10) === iso
    ? iso
    : '';
}

export const emptyLine = () => ({
  sku: '',
  description: '',
  quantity: '',
  unitPrice: '',
  lineTotal: '',
});

export function toForm(po) {
  return {
    poNumber: po.poNumber || '',
    poDate: po.poDate ? formatDate(po.poDate) : '',
    vendorName: po.vendorName || '',
    documentTotal: moneyInput(po.documentTotalPaise),
    lineItems: (po.lineItems || []).map((item) => ({
      sku: item.sku,
      description: item.description,
      quantity: String(item.quantity ?? ''),
      unitPrice: moneyInput(item.unitPricePaise),
      lineTotal: moneyInput(item.lineTotalPaise),
    })),
  };
}

export function validateForm(form) {
  const errors = {};
  const body = {
    poNumber: form.poNumber.trim(),
    poDate: parseDate(form.poDate),
    vendorName: form.vendorName.trim(),
    documentTotalPaise: parseMoney(form.documentTotal),
    lineItems: form.lineItems.map((item) => ({
      sku: item.sku.trim(),
      description: item.description.trim(),
      quantity: Number(item.quantity),
      unitPricePaise: parseMoney(item.unitPrice),
      lineTotalPaise: parseMoney(item.lineTotal),
    })),
  };

  if (!body.poNumber) errors.poNumber = 'PO number is required.';
  if (!body.poDate) errors.poDate = 'Enter a valid DD-MM-YYYY date.';
  if (!body.vendorName) errors.vendorName = 'Vendor is required.';
  if (body.documentTotalPaise === null) {
    errors.documentTotalPaise = 'Enter a valid total.';
  }

  body.lineItems.forEach((item, index) => {
    const prefix = `lineItems.${index}`;

    if (!item.sku) errors[`${prefix}.sku`] = 'SKU is required.';
    if (!item.description) {
      errors[`${prefix}.description`] = 'Description is required.';
    }
    if (!Number.isFinite(item.quantity) || item.quantity <= 0) {
      errors[`${prefix}.quantity`] = 'Quantity must be positive.';
    }
    if (item.unitPricePaise === null || item.unitPricePaise <= 0) {
      errors[`${prefix}.unitPricePaise`] = 'Price must be positive.';
    }
    if (item.lineTotalPaise === null) {
      errors[`${prefix}.lineTotalPaise`] = 'Enter a valid amount.';
    }
  });

  const canSave = Object.keys(errors).length === 0;
  let calculatedTotal = null;

  if (canSave && body.lineItems.length) {
    calculatedTotal = 0;

    body.lineItems.forEach((item, index) => {
      const calculated = item.quantity * item.unitPricePaise;

      if (
        !Number.isFinite(calculated) ||
        calculated > Number.MAX_SAFE_INTEGER ||
        Math.abs(calculated - item.lineTotalPaise) > 100
      ) {
        errors[`lineItems.${index}.lineTotalPaise`] =
          'Amount must match quantity × unit price within ₹1.';
      }

      calculatedTotal += item.lineTotalPaise;
    });

    if (
      !Number.isSafeInteger(calculatedTotal) ||
      Math.abs(calculatedTotal - body.documentTotalPaise) > 100
    ) {
      errors.documentTotalPaise =
        'PO total must match the sum of line amounts within ₹1.';
    }
  }

  return {
    body,
    errors,
    canSave,
    valid: Object.keys(errors).length === 0,
    calculatedTotal,
    warnings: body.lineItems.length ? [] : ['Line items not checked'],
  };
}
```

### Dashboard hook

**New: `frontend/src/hooks/useDashboard.js`**

```js
import { useEffect, useRef, useState } from 'react';
import { purchaseOrderService as service } from '../services/purchaseOrderService.js';

export function useDashboard(onUpload) {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [revision, setRevision] = useState(0);
  const uploadLock = useRef(false);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    service.list()
      .then((data) => {
        if (active) setOrders(data.purchaseOrders);
      })
      .catch((failure) => {
        if (active) setError(failure.message);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => { active = false; };
  }, [revision]);

  async function upload(file) {
    if (!file || uploadLock.current) return;
    setError('');

    if (file.size > 5 * 1024 * 1024) {
      setError('PDF files must be 5 MB or smaller.');
      return;
    }

    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setError('Please choose a PDF file.');
      return;
    }

    uploadLock.current = true;
    setUploading(true);

    try {
      onUpload(await service.upload(file));
    } catch (failure) {
      setError(failure.message);
    } finally {
      uploadLock.current = false;
      setUploading(false);
    }
  }

  return {
    orders,
    loading,
    uploading,
    error,
    upload,
    refresh: () => setRevision((value) => value + 1),
  };
}
```

### Review hook

**New: `frontend/src/hooks/usePurchaseOrder.js`**

```js
import { useEffect, useRef, useState } from 'react';
import { purchaseOrderService as service } from '../services/purchaseOrderService.js';
import { toForm, validateForm } from '../utils/purchaseOrderForm.js';

export function usePurchaseOrder(id, upload, onCreated) {
  const [record, setRecord] = useState(null);
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState('');
  const [serverErrors, setServerErrors] = useState({});
  const [message, setMessage] = useState('');
  const [revision, setRevision] = useState(0);
  const lock = useRef(false);

  useEffect(() => {
    let active = true;

    setRecord(null);
    setForm(null);
    setError('');
    setMessage('');
    setServerErrors({});
    setLoading(true);

    async function load() {
      try {
        if (id === 'new') {
          if (!upload) {
            throw new Error('Upload a PDF from the dashboard to start a review.');
          }

          if (active) {
            setRecord({
              status: 'DRAFT',
              extractionMethod: upload.extractionMethod,
              actionHistory: [],
            });
            setForm(toForm(upload.fields));
            setDirty(true);
          }
        } else {
          const data = await service.get(id);

          if (active) {
            setRecord(data.purchaseOrder);
            setForm(toForm(data.purchaseOrder));
            setDirty(false);
          }
        }
      } catch (failure) {
        if (active) setError(failure.message);
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => { active = false; };
  }, [id, upload, revision]);

  function change(nextForm) {
    setForm(nextForm);
    setDirty(true);
    setServerErrors({});
    setError('');
    setMessage('');
  }

  async function run(operation) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError('');
    setMessage('');

    try {
      await operation();
    } catch (failure) {
      setError(failure.message);

      const fields = Object.fromEntries(
        (failure.fields || []).map((field) => [
          field,
          'Please correct this field.',
        ]),
      );

      if (failure.status === 409 && /PO number/i.test(failure.message)) {
        fields.poNumber = failure.message;
      }

      setServerErrors(fields);
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  function accept(po) {
    setRecord(po);
    setForm(toForm(po));
    setDirty(false);
    setServerErrors({});
  }

  function save() {
    return run(async () => {
      const validation = validateForm(form);
      if (!validation.canSave) {
        throw new Error('Correct the required fields before saving.');
      }

      const data = record._id
        ? await service.edit(record._id, validation.body)
        : await service.create({
            ...validation.body,
            uploadId: upload.uploadId,
          });

      accept(data.purchaseOrder);
      setMessage('Draft saved.');

      if (!record._id) onCreated(data.purchaseOrder._id);
    });
  }

  function submit() {
    return run(async () => {
      if (dirty || !record._id) {
        throw new Error('Save your changes before submitting.');
      }

      if (!validateForm(form).valid) {
        throw new Error('Correct the highlighted fields before submitting.');
      }

      const data = await service.submit(record._id);
      accept(data.purchaseOrder);
      setMessage('Purchase order submitted for approval.');
    });
  }

  function decide(action, remark) {
    return run(async () => {
      const data = await service.decide(record._id, action, remark);
      accept(data.purchaseOrder);
      setMessage(
        action === 'approve'
          ? 'Purchase order approved.'
          : 'Purchase order rejected.',
      );
    });
  }

  async function openPdf() {
    const popup = window.open('about:blank', '_blank');

    if (!popup) {
      setError('Allow pop-ups to open the original PDF.');
      return;
    }

    popup.opener = null;

    try {
      const data = record._id
        ? await service.pdf(record._id)
        : await service.uploadPdf(upload.uploadId);

      popup.location.href = data.url;
    } catch (failure) {
      popup.close();
      setError(failure.message);
    }
  }

  return {
    record, form, loading, busy, dirty, error, serverErrors, message,
    change, save, submit, decide, openPdf,
    refresh: () => setRevision((value) => value + 1),
  };
}
```

### Pages

**New: `frontend/src/pages/LoginPage.jsx`**

The existing `LoginForm` remains responsible for its fields and submission.

```jsx
import LoginForm from '../components/LoginForm.jsx';

export default function LoginPage({ auth }) {
  return (
    <main className="login-layout">
      <section className="login-story">
        <span className="eyebrow">PEP BRANDS / OPERATIONS</span>
        <h1>Every purchase.<br />A clear paper trail.</h1>
        <p>
          Read purchase orders, review the numbers, and keep every
          approval in one place.
        </p>
        <div className="brand-line">mCaffeine <span>×</span> HYPHEN</div>
      </section>

      <section className="login-panel">
        <div className="login-card">
          <span className="eyebrow">PURCHASE ORDER WORKSPACE</span>
          <h2>Welcome back</h2>
          <p className="muted">Sign in with your assigned account.</p>
          <LoginForm onLogin={auth.login} busy={auth.busy} />
          {auth.error && <p className="alert error" role="alert">{auth.error}</p>}
        </div>
      </section>
    </main>
  );
}
```

**New: `frontend/src/pages/DashboardPage.jsx`**

```jsx
import { useState } from 'react';
import { useDashboard } from '../hooks/useDashboard.js';
import { formatDate, formatMoney } from '../utils/purchaseOrderForm.js';

export default function DashboardPage({ user, onUpload }) {
  const dashboard = useDashboard(onUpload);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [view, setView] = useState('all');

  const isCreator = user.roles.includes('CREATOR');
  const isApprover = user.roles.includes('APPROVER');

  const orders = dashboard.orders.filter((po) => {
    const text = `${po.poNumber} ${po.vendorName}`.toLowerCase();

    return text.includes(search.toLowerCase()) &&
      (!status || po.status === status) &&
      (view !== 'mine' || po.creator === user.id) &&
      (view !== 'queue' ||
        (po.status === 'SUBMITTED' && po.creator !== user.id)) &&
      (view !== 'history' || po.actionHistory.some((entry) =>
        String(entry.actor?._id || entry.actor) === user.id &&
        ['APPROVE', 'REJECT'].includes(entry.action),
      ));
  });

  const count = (state) =>
    dashboard.orders.filter((po) => po.status === state).length;

  return (
    <main className="workspace">
      <header className="page-heading">
        <div>
          <span className="eyebrow">PURCHASE ORDERS</span>
          <h1>Your operations, in view.</h1>
          <p className="muted">Review, track, and keep decisions moving.</p>
        </div>
        <button className="secondary" onClick={dashboard.refresh}
          disabled={dashboard.loading || dashboard.uploading}>
          Refresh
        </button>
      </header>

      <section className="stats" aria-label="Purchase order summary">
        {[
          ['Visible orders', dashboard.orders.length],
          ['Awaiting approval', count('SUBMITTED')],
          ['Approved', count('APPROVED')],
          ['Rejected', count('REJECTED')],
        ].map(([label, value]) => (
          <article className="stat-card" key={label}>
            <span className="muted">{label}</span>
            <strong>{value}</strong>
          </article>
        ))}
      </section>

      {isCreator && (
        <section className="upload-card">
          <div>
            <h2>Start with a purchase order PDF</h2>
            <p className="muted">
              Upload one PDF, up to 5 MB. Review the extracted details before submitting.
            </p>
          </div>
          <label className={`button upload-button ${dashboard.uploading ? 'disabled' : ''}`}>
            {dashboard.uploading ? 'Reading PDF…' : 'Upload PDF'}
            <input type="file" accept="application/pdf,.pdf"
              disabled={dashboard.uploading}
              onChange={(event) => {
                dashboard.upload(event.target.files?.[0]);
                event.target.value = '';
              }} />
          </label>
        </section>
      )}

      {dashboard.error && (
        <p className="alert error" role="alert">{dashboard.error}</p>
      )}

      <section className="panel">
        <div className="toolbar">
          <label>
            <span className="sr-only">Search purchase orders</span>
            <input placeholder="Search PO number or vendor"
              value={search} onChange={(event) => setSearch(event.target.value)} />
          </label>
          <label>
            <span className="sr-only">Filter status</span>
            <select value={status} onChange={(event) => setStatus(event.target.value)}>
              <option value="">All statuses</option>
              {['DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED'].map((value) =>
                <option key={value} value={value}>{value}</option>)}
            </select>
          </label>
          <label>
            <span className="sr-only">Filter workspace</span>
            <select value={view} onChange={(event) => setView(event.target.value)}>
              <option value="all">All visible orders</option>
              {isCreator && <option value="mine">My orders</option>}
              {isApprover && <option value="queue">Approval queue</option>}
              {isApprover && <option value="history">My decisions</option>}
            </select>
          </label>
        </div>

        {dashboard.loading ? (
          <p className="empty" role="status">Loading purchase orders…</p>
        ) : !orders.length ? (
          <div className="empty">
            <h2>No purchase orders here yet</h2>
            <p className="muted">
              {dashboard.orders.length
                ? 'Try changing your search or filters.'
                : isCreator
                  ? 'Upload a PDF to create your first draft.'
                  : 'Submitted purchase orders will appear here.'}
            </p>
          </div>
        ) : (
          <div className="table-scroll">
            <table>
              <thead><tr>
                <th>PO number</th><th>Vendor</th><th>Date</th>
                <th className="numeric">Amount</th><th>Status</th>
              </tr></thead>
              <tbody>
                {orders.map((po) => (
                  <tr key={po._id}>
                    <td><a href={`#/po/${po._id}`}>{po.poNumber}</a></td>
                    <td>{po.vendorName}</td>
                    <td>{formatDate(po.poDate)}</td>
                    <td className="numeric">{formatMoney(po.documentTotalPaise)}</td>
                    <td><span className={`status ${po.status.toLowerCase()}`}>
                      {po.status}
                    </span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}
```

**New: `frontend/src/pages/PurchaseOrderPage.jsx`**

```jsx
import { useState } from 'react';
import { usePurchaseOrder } from '../hooks/usePurchaseOrder.js';
import {
  emptyLine,
  formatMoney,
  validateForm,
} from '../utils/purchaseOrderForm.js';

function Field({ label, error, ...props }) {
  return (
    <label className="field">
      <span>{label}</span>
      <input {...props} aria-invalid={Boolean(error)} />
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}

export default function PurchaseOrderPage({ id, upload, user, onCreated }) {
  const review = usePurchaseOrder(id, upload, onCreated);
  const [remark, setRemark] = useState('');

  if (review.loading) {
    return <main className="workspace" role="status">Loading purchase order…</main>;
  }

  if (!review.form || !review.record) {
    return (
      <main className="workspace">
        <a href="#/">← Dashboard</a>
        <p className="alert error" role="alert">{review.error}</p>
        <button onClick={review.refresh}>Try again</button>
      </main>
    );
  }

  const { record, form } = review;
  const validation = validateForm(form);
  const errors = { ...validation.errors, ...review.serverErrors };

  const isOwner = record._id
    ? String(record.creator) === user.id
    : true;

  const editable = user.roles.includes('CREATOR') &&
    isOwner && ['DRAFT', 'REJECTED'].includes(record.status);

  const canDecide = user.roles.includes('APPROVER') &&
    !isOwner && record.status === 'SUBMITTED';

  const disabled = !editable || review.busy;

  function update(field, value) {
    review.change({ ...form, [field]: value });
  }

  function updateLine(index, field, value) {
    update('lineItems', form.lineItems.map((item, position) =>
      position === index ? { ...item, [field]: value } : item,
    ));
  }

  const columns = [
    ['sku', 'SKU', 'text', 'sku'],
    ['description', 'Description', 'text', 'description'],
    ['quantity', 'Quantity', 'number', 'quantity'],
    ['unitPrice', 'Unit price (₹)', 'text', 'unitPricePaise'],
    ['lineTotal', 'Amount (₹)', 'text', 'lineTotalPaise'],
  ];

  return (
    <main className="workspace">
      <a className="back-link" href="#/">← Dashboard</a>

      <header className="page-heading">
        <div>
          <span className="eyebrow">PURCHASE ORDER REVIEW</span>
          <h1>{record.poNumber || 'Review your purchase order'}</h1>
          <p className="muted">
            Extraction: {record.extractionMethod === 'manual'
              ? 'Manual entry'
              : 'Digital PDF text'}
            {review.dirty ? ' · Unsaved changes' : ''}
          </p>
        </div>
        <span className={`status ${record.status.toLowerCase()}`}>
          {record.status}
        </span>
      </header>

      {id === 'new' && upload?.warnings.map((warning) => (
        <p className="alert warning" key={warning}>{warning}</p>
      ))}

      {!editable && (
        <p className="alert">
          This purchase order is read-only.
          {record.status === 'APPROVED' ? ' Approval is final.' : ''}
        </p>
      )}

      {review.error && <p className="alert error" role="alert">{review.error}</p>}
      {review.message && <p className="alert success" role="status">{review.message}</p>}

      <section className="panel section">
        <div className="section-heading">
          <h2>Order details</h2>
          <button className="secondary" onClick={review.openPdf}
            disabled={review.busy}>Open original PDF ↗</button>
        </div>

        <div className="field-grid">
          <Field label="PO number" value={form.poNumber}
            error={errors.poNumber} disabled={disabled}
            onChange={(event) => update('poNumber', event.target.value)} />
          <Field label="PO date (DD-MM-YYYY)" value={form.poDate}
            placeholder="15-11-2026" error={errors.poDate} disabled={disabled}
            onChange={(event) => update('poDate', event.target.value)} />
          <Field label="Vendor name" value={form.vendorName}
            error={errors.vendorName} disabled={disabled}
            onChange={(event) => update('vendorName', event.target.value)} />
        </div>
      </section>

      <section className="panel section">
        <div className="section-heading">
          <div>
            <h2>Line items</h2>
            <p className="muted">Check quantities, prices, and amounts against the PDF.</p>
          </div>
          {editable && (
            <button className="secondary" disabled={review.busy}
              onClick={() => update('lineItems', [...form.lineItems, emptyLine()])}>
              + Add item
            </button>
          )}
        </div>

        {!form.lineItems.length ? (
          <p className="alert warning">Line items not checked</p>
        ) : (
          <div className="table-scroll">
            <table className="item-table">
              <thead><tr>
                {columns.map(([, label]) => <th key={label}>{label}</th>)}
                {editable && <th>Action</th>}
              </tr></thead>
              <tbody>
                {form.lineItems.map((item, index) => (
                  <tr key={index}>
                    {columns.map(([field, label, type, errorField]) => {
                      const error = errors[`lineItems.${index}.${errorField}`];

                      return (
                        <td key={field}>
                          <input aria-label={`Item ${index + 1}: ${label}`}
                            type={type} step={type === 'number' ? 'any' : undefined}
                            inputMode={['quantity', 'unitPrice', 'lineTotal'].includes(field)
                              ? 'decimal' : undefined}
                            value={item[field]} disabled={disabled}
                            aria-invalid={Boolean(error)}
                            onChange={(event) => updateLine(index, field, event.target.value)} />
                          {error && <small className="field-error">{error}</small>}
                        </td>
                      );
                    })}
                    {editable && (
                      <td><button className="text-button" disabled={review.busy}
                        aria-label={`Remove item ${index + 1}`}
                        onClick={() => update('lineItems',
                          form.lineItems.filter((_, position) => position !== index))}>
                        Remove
                      </button></td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        <div className="totals">
          <p className="muted">
            Sum of line amounts: <strong>{formatMoney(validation.calculatedTotal)}</strong>
          </p>
          <Field label="PO total (₹)" value={form.documentTotal}
            error={errors.documentTotalPaise} disabled={disabled}
            inputMode="decimal"
            onChange={(event) => update('documentTotal', event.target.value)} />
        </div>

        {editable && (
          <div className="actions">
            <button className="secondary" onClick={review.save}
              disabled={review.busy || !review.dirty || !validation.canSave}>
              {review.busy ? 'Working…' : 'Save draft'}
            </button>
            <button onClick={review.submit}
              disabled={review.busy || review.dirty || !record._id || !validation.valid}>
              {record.status === 'REJECTED' ? 'Resubmit for approval' : 'Submit for approval'}
            </button>
            {review.dirty && <span className="muted">Save changes before submitting.</span>}
          </div>
        )}
      </section>

      {canDecide && (
        <section className="panel section">
          <h2>Finance decision</h2>
          <label className="field">
            <span>Remark / rejection reason</span>
            <textarea value={remark} disabled={review.busy}
              onChange={(event) => setRemark(event.target.value)}
              placeholder="A reason is required when rejecting." />
          </label>
          <div className="actions">
            <button disabled={review.busy}
              onClick={() => review.decide('approve', remark.trim())}>Approve</button>
            <button className="danger"
              disabled={review.busy || !remark.trim()}
              onClick={() => review.decide('reject', remark.trim())}>Reject</button>
          </div>
        </section>
      )}

      <section className="panel section">
        <h2>Action history</h2>
        {!record.actionHistory.length ? (
          <p className="muted">No workflow actions yet.</p>
        ) : (
          <ol className="history">
            {record.actionHistory.map((entry, index) => {
              const actorId = String(entry.actor?._id || entry.actor);

              return (
                <li key={entry._id || index}>
                  <strong>{entry.action}</strong>
                  <p className="muted">
                    {entry.actor?.username ||
                      (actorId === user.id ? user.username : actorId)}
                    {' · '}
                    {new Date(entry.at).toLocaleString('en-IN', {
                      timeZone: 'Asia/Kolkata',
                    })} IST
                  </p>
                  {entry.remark && <p>{entry.remark}</p>}
                </li>
              );
            })}
          </ol>
        )}
      </section>
    </main>
  );
}
```

### Authentication expiry handling

In **`frontend/src/hooks/useAuth.js`**, add a separate effect:

```js
useEffect(() => {
  function handleExpiry() {
    setUser(null);
    setError('Your login expired. Please sign in again.');
  }

  window.addEventListener('auth:expired', handleExpiry);
  return () => window.removeEventListener('auth:expired', handleExpiry);
}, []);
```

Replace the `catch` block inside `logout`:

```js
} catch (failure) {
  if (failure.status === 401) {
    setUser(null);
  } else {
    setError(failure.message);
  }
}
```

### App navigation

**Replace: `frontend/src/App.jsx`**

Hash-based navigation supports direct PO links and browser back/forward without adding a router dependency.

```jsx
import { useEffect, useState } from 'react';
import { useAuth } from './hooks/useAuth.js';
import LoginPage from './pages/LoginPage.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import PurchaseOrderPage from './pages/PurchaseOrderPage.jsx';

export default function App() {
  const auth = useAuth();
  const [route, setRoute] = useState(window.location.hash || '#/');
  const [upload, setUpload] = useState(null);

  useEffect(() => {
    const update = () => setRoute(window.location.hash || '#/');
    window.addEventListener('hashchange', update);
    return () => window.removeEventListener('hashchange', update);
  }, []);

  useEffect(() => {
    if (!auth.user) setUpload(null);
  }, [auth.user]);

  if (auth.checking) {
    return <main className="loading-screen" role="status">Opening your workspace…</main>;
  }

  if (!auth.user) return <LoginPage auth={auth} />;

  const match = route.match(/^#\/po\/([a-f0-9]{24}|new)$/i);

  function uploaded(data) {
    setUpload(data);
    window.location.hash = '/po/new';
  }

  async function logout() {
    await auth.logout();
  }

  return (
    <>
      <header className="app-header">
        <a className="wordmark" href="#/">PEP<span> / PO WORKSPACE</span></a>
        <div className="account">
          <span>{auth.user.username}</span>
          <span className="role-label">{auth.user.roles.join(' + ')}</span>
          <button className="secondary" onClick={logout} disabled={auth.busy}>
            {auth.busy ? 'Logging out…' : 'Log out'}
          </button>
        </div>
      </header>

      {auth.error && <p className="alert error" role="alert">{auth.error}</p>}

      {match ? (
        <PurchaseOrderPage
          key={auth.user.id}
          id={match[1]}
          upload={upload}
          user={auth.user}
          onCreated={(id) => { window.location.hash = `/po/${id}`; }}
        />
      ) : (
        <DashboardPage key={auth.user.id} user={auth.user} onUpload={uploaded} />
      )}
    </>
  );
}
```

### Styling

**New: `frontend/src/styles.css`**

```css
:root {
  font-family: Inter, "Segoe UI", sans-serif;
  color: #24352f;
  background: #f6f5ef;
  font-synthesis: none;
  line-height: 1.5;
}
* { box-sizing: border-box; }
body { margin: 0; }
button, input, select, textarea { font: inherit; }
button, .button {
  display: inline-flex; align-items: center; justify-content: center;
  gap: .5rem; border: 1px solid transparent; border-radius: 8px;
  padding: .7rem 1rem; background: #215743; color: white;
  font-weight: 600; cursor: pointer; text-decoration: none;
}
button:hover, .button:hover { background: #174332; }
button:disabled, .disabled { opacity: .5; cursor: not-allowed; }
button.secondary { background: white; border-color: #d5ddd5; color: #294d3c; }
button.danger { background: #a43b35; }
button.text-button { background: transparent; color: #a43b35; padding: .4rem; }
a { color: #215743; text-underline-offset: 3px; }
a:hover { color: #102f23; }
:focus-visible { outline: 3px solid #bc8e38; outline-offset: 3px; }
h1, h2, p { margin-top: 0; }
h1 { font-size: clamp(1.8rem, 3vw, 2.7rem); line-height: 1.15; letter-spacing: -.04em; }
h2 { font-size: 1.1rem; margin-bottom: .6rem; }
.muted { color: #68756d; font-size: .9rem; }
.eyebrow { display: block; color: #67816c; font-size: .7rem; font-weight: 700; letter-spacing: .16em; margin-bottom: .8rem; }
.app-header {
  min-height: 80px; padding: 1rem 4vw; display: flex; align-items: center;
  justify-content: space-between; gap: 1rem; background: #fff;
  border-bottom: 1px solid #e0e5dc;
}
.wordmark { font-weight: 800; font-size: 1.5rem; text-decoration: none; letter-spacing: -.05em; }
.wordmark span { font-size: .65rem; letter-spacing: .1em; margin-left: .6rem; color: #7b867e; }
.account { display: flex; align-items: center; flex-wrap: wrap; gap: .8rem; font-size: .85rem; }
.role-label { color: #68756d; font-size: .7rem; }
.workspace { max-width: 1400px; margin: auto; padding: 2.5rem 4vw 4rem; }
.page-heading, .section-heading { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
.page-heading p, .section-heading p { margin-bottom: 0; }
.stats { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1rem; margin: 1.5rem 0; }
.stat-card, .panel { background: white; border: 1px solid #e1e5db; border-radius: 12px; }
.stat-card { padding: 1.3rem; }
.stat-card strong { display: block; font-size: 2rem; margin-top: .4rem; }
.upload-card {
  display: flex; align-items: center; justify-content: space-between; gap: 1.5rem;
  border: 1px dashed #9aaf99; border-radius: 12px; padding: 1.5rem;
  background: #edf2e7; margin: 1.5rem 0;
}
.upload-card p { margin-bottom: 0; }
.upload-button { position: relative; flex-shrink: 0; }
.upload-button input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; }
.upload-button:focus-within { outline: 3px solid #bc8e38; outline-offset: 3px; }
.toolbar { padding: 1.2rem; display: flex; gap: .8rem; flex-wrap: wrap; }
.toolbar label:first-child { flex: 1; min-width: 220px; }
input, select, textarea {
  width: 100%; padding: .7rem .8rem; border: 1px solid #ced7cd;
  border-radius: 7px; background: white; color: #24352f;
}
input:disabled, textarea:disabled { background: #f5f6f1; color: #59675d; }
input[aria-invalid="true"] { border-color: #ba5149; background: #fff8f6; }
textarea { min-height: 100px; resize: vertical; }
.table-scroll { overflow-x: auto; }
table { width: 100%; border-collapse: collapse; text-align: left; font-size: .9rem; }
th { background: #f7f8f3; color: #6a786d; font-size: .72rem; text-transform: uppercase; letter-spacing: .05em; }
th, td { padding: 1rem 1.2rem; border-bottom: 1px solid #edf0e9; vertical-align: top; }
tbody tr:last-child td { border-bottom: 0; }
tbody tr:hover { background: #fcfdf9; }
.numeric { text-align: right; white-space: nowrap; }
.status { display: inline-block; padding: .3rem .65rem; border-radius: 20px; font-size: .65rem; letter-spacing: .05em; font-weight: 700; white-space: nowrap; }
.draft { color: #626b64; background: #edf0eb; }
.submitted { color: #87651e; background: #fbf0cc; }
.approved { color: #226342; background: #e1f1e2; }
.rejected { color: #a43b35; background: #fae9e4; }
.empty { padding: 3rem 1.5rem; text-align: center; }
.section { margin-top: 1.3rem; padding: 1.5rem; }
.field-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 1rem; }
.field { display: flex; flex-direction: column; gap: .4rem; font-size: .85rem; }
.field-error { display: block; color: #a43b35; font-size: .75rem; margin-top: .3rem; }
.item-table { min-width: 850px; }
.item-table th, .item-table td { padding: .7rem .4rem; }
.item-table td:nth-child(2) { min-width: 250px; }
.item-table input { min-width: 100px; }
.totals { display: grid; grid-template-columns: 1fr minmax(220px, 320px); align-items: center; gap: 2rem; margin-top: 1.5rem; }
.actions { display: flex; align-items: center; gap: .8rem; flex-wrap: wrap; margin-top: 1.5rem; }
.alert { padding: 1rem; background: #edf2eb; border-radius: 8px; font-size: .9rem; margin: 1rem 0; }
.alert.error { color: #983a34; background: #fcece8; }
.alert.warning { color: #815f1f; background: #fbf2d8; }
.alert.success { color: #226342; background: #e5f2e5; }
.back-link { display: inline-block; margin-bottom: 1.5rem; font-size: .85rem; }
.history { padding-left: 1.2rem; }
.history li { padding: .5rem 0 .8rem .5rem; }
.history p { margin: .3rem 0 0; overflow-wrap: anywhere; }
.login-layout { display: grid; grid-template-columns: 1fr 1fr; min-height: 100vh; }
.login-story { background: #203f32; color: #f5f2df; padding: clamp(2rem, 7vw, 7rem); display: flex; flex-direction: column; justify-content: center; }
.login-story h1 { font-size: clamp(2.8rem, 5vw, 5rem); margin-top: 2rem; }
.login-story .eyebrow { color: #c6d4ad; }
.login-story p { max-width: 390px; color: #c7d0c0; }
.brand-line { margin-top: 4rem; font-weight: 700; letter-spacing: .08em; }
.brand-line span { margin: 0 1rem; color: #a4b193; }
.login-panel { display: flex; align-items: center; justify-content: center; padding: 2rem; }
.login-card { width: min(100%, 380px); }
.login-card > h2 { font-size: 2rem; letter-spacing: -.04em; }
.login-card form h2 { display: none; }
.login-card form label { font-size: .85rem; }
.login-card form button { width: 100%; margin-top: .5rem; }
.loading-screen { min-height: 100vh; display: grid; place-items: center; }
.sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden; clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
@media (max-width: 800px) {
  .stats, .field-grid { grid-template-columns: repeat(2, 1fr); }
  .login-layout { grid-template-columns: 1fr; }
  .login-story { padding: 2rem; }
  .login-story h1 { margin: 1rem 0; font-size: 2.7rem; }
  .brand-line { margin-top: 1rem; }
  .login-panel { padding: 3rem 1.5rem; }
  .wordmark span, .role-label { display: none; }
}
@media (max-width: 520px) {
  .field-grid, .totals { grid-template-columns: 1fr; }
  .page-heading, .upload-card, .section-heading { align-items: flex-start; flex-direction: column; }
  .workspace { padding-top: 1.5rem; }
  .section { padding: 1rem; }
  .account { gap: .5rem; }
  .stat-card { padding: 1rem; }
}
```

In **`frontend/src/main.jsx`**, add:

```js
import './styles.css';
```

After approval, I’ll implement these pages, run the production build, and verify the login, upload/review, save/submit, approval/rejection, and read-only states.

**Approve this frontend implementation?**

> in frontend/src/styles.css change the line - { box-sizing: border-box; } to \* { box-sizing: border-box; }

Confirmed—the proposed `frontend/src/styles.css` will use:

```css
* { box-sizing: border-box; }
```

No files have been changed yet; the frontend implementation is still awaiting your approval.

> in usePurchaseOrder.js, when id is new, also load any errors from upload.validation.errors into serverErrors so upload validation errors highlight right away.

Agreed. In the `id === 'new'` branch, I’ll load the upload validation errors alongside the extracted fields:

```diff
 setForm(toForm(upload.fields));
+setServerErrors(upload.validation?.errors || {});
 setDirty(true);
```

The upload’s general `totals` error also needs rendering on the review page:

```jsx
{errors.totals && (
  <p className="alert error" role="alert">{errors.totals}</p>
)}
```

These changes are added to the proposal. No files have been changed yet.

> check what is remaining as of now

</details>

The **backend is largely implemented; the full frontend and deployment are the main remaining work.**

| Area | Current status / remaining work |
|---|---|
| Authentication | JWT login, logout, password hashing, and role checks implemented. Successful live login still needs verification after your seeding. |
| PO workflow | Creation, editing, submission, approval, rejection, resubmission, ownership rules, and history implemented. Live MongoDB workflow testing remains. |
| PDF processing | Upload endpoints, digital header/line extraction, duplicate checks, total checks, and manual fallback implemented. All four samples tested locally. |
| Cloud storage | Supabase upload and signed-link code implemented. Actual private-bucket upload and reopening remain unverified. |
| Frontend | Only the basic login/account screen exists. The styled login, dashboard, upload/review page, hooks, services, and CSS are **proposed but not yet applied**. |
| Deployment | Public frontend/backend hosting, production environment variables, cookies/CORS, and deployed health check remain. |
| Tests | Only health tests are saved in the repository. Authentication/workflow/upload checks ran as temporary scripts with mocked database/storage operations. |
| README | Needs updating: identity, live URL, test logins, JWT/seeding setup, architecture diagram, request journey, permissions, extraction behavior, and limitations. |
| Submission | Public GitHub repository with the required name, incremental commits, and full AI transcript in `/ai-session/` remain unconfirmed. |

The frontend proposal also includes your two corrections:

- `* { box-sizing: border-box; }`
- Load `upload.validation.errors` immediately and display the general totals error.

**Next:** apply the frontend after your approval, then verify the complete flow with MongoDB and Supabase before deploying. OCR and the demo video are optional.

> apply frontend

>
> The login, dashboard, and review pages are now in place, including both of your corrections. The production build is running; next I’ll check form validation and the role-based page states.
>
> >
> - Ran `@'
> import assert from 'node:assert/strict';
> import { build } from 'esbuild';
> import { createRequire } from 'node:module';
> import Module from 'node:module';
> import { toForm, validateForm, emptyLine, formatDate } from './src/utils/purchaseOrderForm.js';
> const require = createRequire(import.meta.url);
> const React = require('react');
> const { renderToStaticMarkup } = require('react-dom/server');
> const sample = { _id:'111111111111111111111111', poNumber:'PO-2026-001', poDate:'2026-11-15', vendorName:'ABC Industries', creator:'creator-id', status:'DRAFT', extractionMethod:'text_layer', documentTotalPaise:25420000, actionHistory:[], lineItems:[{_id:'strip-this-id',sku:'MC-001',description:'Body Wash',quantity:500,unitPricePaise:12000,lineTotalPaise:6000000},{sku:'MC-014',description:'Face Scrub',quantity:300,unitPricePaise:9500,lineTotalPaise:2850000},{sku:'HY-203',description:'Sunscreen',quantity:200,unitPricePaise:18000,lineTotalPaise:3600000},{sku:'MC-027',description:'Body Scrub',quantity:150,unitPricePaise:21000,lineTotalPaise:3150000},{sku:'HY-118',description:'Serum',quantity:400,unitPricePaise:24550,lineTotalPaise:9820000}] };
> const form=toForm(sample);
> assert.equal(form.poDate,'15-11-2026');
> assert.equal(formatDate(sample.poDate),'15-11-2026');
> assert.equal(validateForm(form).valid,true);
> assert.equal(validateForm(form).calculatedTotal,25420000);
> assert.equal(validateForm(form).body.lineItems[0]._id,undefined);
> for(const value of ['\u20b92,54,200.00','Rs. 254200','INR 2,54,200','254,200'])assert.equal(validateForm({...form,documentTotal:value}).body.documentTotalPaise,25420000);
> assert.equal(validateForm({...form,poDate:'30-02-2026'}).valid,false);
> assert.equal(validateForm({...form,documentTotal:'142500'}).canSave,true);
> assert.equal(validateForm({...form,documentTotal:'142500'}).valid,false);
> assert.equal(validateForm({...form,lineItems:[emptyLine()]}).canSave,false);
> assert.deepEqual(validateForm({...form,lineItems:[]}).warnings,['Line items not checked']);
> const noop=()=>{};
> async function component(file){
>  const result=await build({entryPoints:[file],bundle:true,write:false,platform:'node',format:'cjs',jsx:'automatic',external:['react','react/*'],plugins:[{name:'mock-page-hooks',setup(builder){builder.onLoad({filter:/useDashboard\.js$/},()=>({contents:'export function useDashboard(){ return globalThis.__dashboard; }',loader:'js'}));builder.onLoad({filter:/usePurchaseOrder\.js$/},()=>({contents:'export function usePurchaseOrder(){ return globalThis.__review; }',loader:'js'}));}}]});
>  const compiled=new Module(process.cwd()+'/inline-ui-verification.cjs');
>  compiled.paths=Module._nodeModulePaths(process.cwd());
>  compiled._compile(result.outputFiles[0].text,compiled.id);
>  return compiled.exports.default;
> }
> const Login=await component('src/pages/LoginPage.jsx');
> let html=renderToStaticMarkup(React.createElement(Login,{auth:{login:noop,busy:false,error:'Invalid username or password.'}}));
> assert.ok(html.includes('Welcome back'));
> assert.ok(html.includes('type="password"'));
> assert.ok(html.includes('autoComplete="current-password"'));
> assert.ok(html.includes('role="alert"'));
> const Dashboard=await component('src/pages/DashboardPage.jsx');
> globalThis.__dashboard={orders:[sample],loading:false,uploading:false,error:'',refresh:noop,upload:noop};
> html=renderToStaticMarkup(React.createElement(Dashboard,{user:{id:'creator-id',roles:['CREATOR']},onUpload:noop}));
> assert.ok(html.includes('Upload PDF'));assert.ok(html.includes('#/po/'+sample._id));assert.ok(html.includes('15-11-2026'));
> html=renderToStaticMarkup(React.createElement(Dashboard,{user:{id:'approver-id',roles:['APPROVER']},onUpload:noop}));
> assert.ok(!html.includes('Upload PDF'));assert.ok(html.includes('Approval queue'));assert.ok(html.includes('My decisions'));
> const Review=await component('src/pages/PurchaseOrderPage.jsx');
> function renderReview(record,user,extra={}){
>  globalThis.__review={record,form,loading:false,busy:false,dirty:false,error:'',serverErrors:{},message:'',change:noop,save:noop,submit:noop,decide:noop,openPdf:noop,refresh:noop,...extra};
>  return renderToStaticMarkup(React.createElement(Review,{id:record._id||'new',user,upload:{warnings:[]},onCreated:noop}));
> }
> html=renderReview({...sample,_id:undefined},{id:'creator-id',roles:['CREATOR']},{dirty:true,serverErrors:{poNumber:'Upload field error',totals:'Upload totals error'}});
> assert.ok(html.includes('Upload field error'));assert.ok(html.includes('Upload totals error'));assert.ok(html.includes('aria-invalid="true"'));
> assert.ok(/<button[^>]*disabled=""[^>]*>Submit for approval/.test(html));
> html=renderReview({...sample,status:'SUBMITTED'},{id:'creator-id',roles:['CREATOR']});
> assert.ok(html.includes('read-only'));assert.ok(!html.includes('Save draft'));assert.ok(!html.includes('Finance decision'));assert.ok(html.includes('disabled=""'));
> html=renderReview({...sample,status:'SUBMITTED'},{id:'approver-id',roles:['APPROVER']});
> assert.ok(html.includes('Finance decision'));assert.ok(html.includes('>Approve</button>'));assert.ok(/<button[^>]*disabled=""[^>]*>Reject/.test(html));
> html=renderReview({...sample,status:'SUBMITTED'},{id:'creator-id',roles:['CREATOR','APPROVER']});
> assert.ok(!html.includes('Finance decision'));
> html=renderReview({...sample,status:'REJECTED'},{id:'creator-id',roles:['CREATOR']});assert.ok(html.includes('Resubmit for approval'));assert.ok(html.includes('Save draft'));
> html=renderReview({...sample,status:'APPROVED',actionHistory:[{actor:'approver-id',action:'APPROVE',at:'2026-11-27T15:00:00Z',remark:'Confirmed'}]},{id:'approver-id',username:'approver1',roles:['APPROVER']});
> assert.ok(html.includes('Approval is final.'));assert.ok(html.includes('Confirmed'));assert.ok(html.includes('approver1'));assert.ok(!html.includes('Finance decision'));
> console.log('Form conversion/validation and rendered login, dashboard, upload error, creator/approver/dual-role, rejected and approved page-state checks passed. API calls were mocked.');
> '@ | node --input-type=module -`
>
> </details>
</details>

Applied the frontend:

- Styled login page.
- Dashboard with search, filters, summaries, and PDF upload.
- PO review page with editable fields, validation, workflow actions, and history.
- Separate hooks and services.

Both requested corrections are included. Production build and mocked page-state/validation checks passed. Live browser-to-backend testing remains.

> start Live browser-to-backend testing

>
> MCP server elicitation
>
> Status: completed
> Action: accept
</details>

Live browser testing is blocked: the browser connection is unavailable, and the fallback stopped because it couldn’t reliably determine the browser’s current URL.

Vite is running at **http://localhost:5173**. Backend startup was launched but hasn’t been confirmed ready. No browser tests completed, and no source files or test records were changed.

> are you sending any message when the db gets connected

Currently, there’s no separate “MongoDB connected” message. After MongoDB connects and the indexes initialize, the backend logs:

```text
Server listening on port 3000
```

If startup fails, it logs:

```text
Backend startup failed. Check database and JWT configuration.
```

Both messages include a timestamp.

> add the connection message as well

I’ll add a timestamped message in `backend/src/server.js` immediately after `mongoose.connect()` succeeds:

```diff
 await mongoose.connect(process.env.MONGODB_URI, {
   serverSelectionTimeoutMS: 5000,
 });

+console.log(JSON.stringify({
+  timestamp: new Date().toISOString(),
+  message: 'MongoDB connected successfully.',
+}));
```

It won’t print the connection URI or credentials. Approve this change?

> yes

</details>

Added the timestamped **“MongoDB connected successfully.”** log immediately after connection succeeds. Syntax check passed. Restart the backend to see it.

> now check if everthing is working fine

>
> The frontend build, backend tests, and live `/health` check pass; MongoDB is connected. The login-check process hit a localhost IPv6 connection error, while a separate endpoint check succeeded. I’m retrying against `127.0.0.1` to verify the logins.
>
> </details>

Not everything is ready yet. Current checks show:

- Frontend build and all three backend tests pass.
- Live frontend responds; `/health` returns **200**, with MongoDB connected.
- JWT configuration and frontend API URL are valid.
- Supabase bucket is reachable and **private**.
- Both unique database indexes exist.
- Missing/invalid authentication correctly returns **401**.

**Blocker:** the configured MongoDB database contains **zero users**. All four test logins therefore return `401`.

Run this from `backend`:

```powershell
npm.cmd run seed
```

Successful login and the full upload/approval workflow still need live verification afterward. No source files or database records were changed during these checks.

> \
> \> mcaffeine-backend@0.1.0 seed\
> \> node seed.js\
> \
> Created user: creator1\
> Created user: creator2\
> Created user: approver1\
> Created user: lead1

>
> The backend isn’t listening on port 3000 right now. I’ll start it and retry the
>
> The backend isn’t currently listening, so the login requests couldn’t reach it. I’ll start it and repeat the checks.
>
> </details>

Verified against the running backend:

- All four users log in successfully with the correct roles.
- JWT signatures and HttpOnly cookies are valid.
- Current-user and PO-list endpoints return **200**.
- Missing or tampered JWTs return **401**.
- The MongoDB connection message appears correctly.
- Supabase is reachable and the bucket is private.

There are no POs yet, so ownership isolation and the upload-to-approval workflow still need live testing with test records.

> i want you to test against the  4 sample pdfs i gave you and return the output

</details>

All four PDFs behaved as expected against the **live backend, MongoDB, and private Supabase storage**.

| Sample | HTTP result | Output |
|---|---|---|
| 1 — Digital | **201 Created** | `PO-2026-001`, ABC Industries, date `2026-11-15`, five items, total **₹2,54,200**. Validation passed; saved as DRAFT. |
| 2 — Mismatch | **201 Created** | `PO-2026-003`, XYZ Cosmetics LLP, date `2026-11-20`, three items. Printed total **₹1,42,500**, calculated total **₹1,24,500**. |
| 3 — Resent | **409 Conflict** | Returned exactly **“PO number already exists”**. No duplicate PO created. |
| 4 — Garbled | **201 Created** | Extraction method `manual`. Header fields remained blank, items empty, total `null`; required-field errors returned. |

Sample 1’s extracted items:

| SKU | Quantity | Unit price | Amount |
|---|---:|---:|---:|
| MC-001 | 500 | ₹120.00 | ₹60,000 |
| MC-014 | 300 | ₹95.00 | ₹28,500 |
| HY-203 | 200 | ₹180.00 | ₹36,000 |
| MC-027 | 150 | ₹210.00 | ₹31,500 |
| HY-118 | 400 | ₹245.50 | ₹98,200 |

The wrapped MC-027 description was preserved: “Coffee Body Scrub with Arabica Extract and Walnut Shell 250g.”

For sample 2, submitting the draft returned **400**:

```json
{
  "message": "Line totals do not match the purchase order total."
}
```

It correctly remained **DRAFT**.

Sample 4 returned:

```text
This PDF cannot be read automatically. Enter the details manually.
```

All three accepted uploads reopened through signed links, and downloaded PDF bytes matched the originals.

**Test data retained:** two drafts under `creator1` and three stored PDFs. No PO was approved.

Test inputs: :codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_1_digital.pdf" purpose="source"}, :codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_2_mismatch.pdf" purpose="source"}, :codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_3_resent.pdf" purpose="source"}, :codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_4_garbled.pdf" purpose="source"}.

> so is everything done

**The main app is implemented, but the assignment isn’t fully finished yet.**

Confirmed working: JWT login for all four users, role/workflow checks, PDF extraction, duplicate detection, mismatch blocking, private Supabase uploads, and original-PDF retrieval.

Still remaining:

- **Browser testing:** verify the full frontend flow, including rejection/resubmission and approval, against the live backend.
- **Deployment:** public frontend/backend URLs and production configuration.
- **README:** complete the required identity, logins, architecture, setup, permissions, and limitations.
- **Submission:** confirm the correctly named public GitHub repository and include the full AI transcript in `/ai-session/`.

Only the health tests are saved as repeatable tests; the other checks ran as temporary scripts. OCR and a demo video are optional.

> change the original PDF button on PurchaseOrderPage so it does not open a new tab or popup. Instead, add a toggle button ("Show original PDF" / "Hide original PDF") that fetches the signed URL and renders a sticky side-by-side split view on the same page with the PO form on the left and an embedded PDF iframe on the right (stacking vertically on mobile), plus a fallback link inside the panel in case the browser blocks embedded PDFs.

</details>

I’ll replace popup opening with an inline preview. Showing it will fetch a fresh signed URL; hiding it will remove the iframe. The PDF panel will stay sticky on desktop and stack below the form on smaller screens.

**No files changed yet.** Proposed changes:

In **`frontend/src/hooks/usePurchaseOrder.js`**, add preview state:

```js
const [pdfVisible, setPdfVisible] = useState(false);
const [pdfUrl, setPdfUrl] = useState('');
const [pdfLoading, setPdfLoading] = useState(false);
const [pdfError, setPdfError] = useState('');
const pdfRequest = useRef(0);
```

At the beginning of the existing loading effect:

```js
pdfRequest.current += 1;
setPdfVisible(false);
setPdfUrl('');
setPdfLoading(false);
setPdfError('');
```

Replace that effect’s cleanup:

```js
return () => {
  active = false;
  pdfRequest.current += 1;
};
```

Replace `openPdf()` with:

```js
async function loadPdf() {
  const requestId = ++pdfRequest.current;
  setPdfLoading(true);
  setPdfError('');
  setPdfUrl('');

  try {
    const data = record._id
      ? await service.pdf(record._id)
      : await service.uploadPdf(upload.uploadId);

    if (requestId === pdfRequest.current) {
      setPdfUrl(data.url);
    }
  } catch (failure) {
    if (requestId === pdfRequest.current) {
      setPdfError(failure.message);
    }
  } finally {
    if (requestId === pdfRequest.current) {
      setPdfLoading(false);
    }
  }
}

function togglePdf() {
  if (pdfVisible) {
    pdfRequest.current += 1;
    setPdfVisible(false);
    setPdfUrl('');
    setPdfLoading(false);
    setPdfError('');
    return;
  }

  setPdfVisible(true);
  loadPdf();
}
```

Update the hook’s return value:

```js
return {
  record, form, loading, busy, dirty, error, serverErrors, message,
  change, save, submit, decide,
  pdfVisible, pdfUrl, pdfLoading, pdfError,
  togglePdf,
  retryPdf: loadPdf,
  refresh: () => setRevision((value) => value + 1),
};
```

In **`frontend/src/pages/PurchaseOrderPage.jsx`**, update the main container:

```diff
- return <main className="workspace">
+ return <main className="workspace purchase-order-workspace">
```

Replace the original PDF button:

```jsx
<button
  type="button"
  className="secondary"
  onClick={review.togglePdf}
  disabled={review.busy}
  aria-expanded={review.pdfVisible}
  aria-controls="original-pdf-panel"
>
  {review.pdfVisible ? 'Hide original PDF' : 'Show original PDF'}
</button>
```

Wrap the existing sections—from **Order details** through **Action history**—in:

```jsx
<div className={`review-layout ${review.pdfVisible ? 'with-pdf' : ''}`}>
  <div className="review-form">
    {/* Existing Order details, Line items, Finance decision,
        and Action history sections remain here. */}
  </div>

  {review.pdfVisible && (
    <aside
      id="original-pdf-panel"
      className="panel pdf-panel"
      aria-labelledby="original-pdf-title"
      aria-busy={review.pdfLoading}
    >
      <h2 id="original-pdf-title">Original PDF</h2>

      {review.pdfLoading && (
        <p className="muted" role="status">Loading original PDF…</p>
      )}

      {review.pdfError && (
        <div>
          <p className="alert error" role="alert">{review.pdfError}</p>
          <button
            type="button"
            className="secondary"
            onClick={review.retryPdf}
          >
            Try again
          </button>
        </div>
      )}

      {review.pdfUrl && (
        <>
          <p className="muted pdf-fallback">
            PDF not displaying?{' '}
            <a href={review.pdfUrl}>Open the PDF directly</a>.
          </p>
          <iframe
            className="pdf-frame"
            src={review.pdfUrl}
            title={`Original PDF for ${record.poNumber || 'purchase order'}`}
            referrerPolicy="no-referrer"
          />
        </>
      )}
    </aside>
  )}
</div>
```

The fallback link uses the **current tab**, with no `target="_blank"`.

Append to **`frontend/src/styles.css`**:

```css
.purchase-order-workspace {
  max-width: 1600px;
}

.review-layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: 1.5rem;
  align-items: start;
}

.review-layout.with-pdf {
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
}

.review-form {
  min-width: 0;
}

.pdf-panel {
  position: sticky;
  top: 1rem;
  align-self: start;
  display: flex;
  flex-direction: column;
  height: calc(100dvh - 2rem);
  min-height: 420px;
  min-width: 0;
  margin-top: 1.3rem;
  padding: 1rem;
}

.pdf-fallback {
  margin-bottom: .8rem;
}

.pdf-frame {
  display: block;
  flex: 1;
  width: 100%;
  min-height: 0;
  border: 1px solid #e1e5db;
  border-radius: 8px;
  background: #f5f6f1;
}

.with-pdf .field-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}

.with-pdf .totals {
  grid-template-columns: minmax(0, 1fr);
  gap: 1rem;
}

@media (max-width: 1000px) {
  .review-layout.with-pdf {
    grid-template-columns: minmax(0, 1fr);
  }

  .pdf-panel {
    position: static;
    height: 70dvh;
    margin-top: 0;
  }
}

@media (max-width: 520px) {
  .with-pdf .field-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
```

Approve these changes?

> yes

</details>

Implemented the inline PDF preview:

- **Show original PDF / Hide original PDF** toggle.
- Sticky PDF panel beside the form on desktop; stacked on mobile.
- Embedded iframe with a same-tab fallback link.
- Loading, error, and retry states; no popup calls.

Production build and simulated preview checks passed. Actual browser embedding remains unverified.



>Inspect my PDF parser first. Add an OCR fallback using @google/genai (gemini-2.5-flash) ONLY when the PDF text layer is empty or garbled (like sample_4_garbled.pdf). Keep normal digital PDFs (text_layer) unchanged.

>Rules:

>Env & Config: Read GEMINI_API_KEY from env vars and add GEMINI_API_KEY= to backend/.env.example. Never hardcode keys.

>Gemini Extraction: Send the PDF buffer with temperature: 0, responseMimeType: "application/json", and a strict responseSchema for po_number, po_date (YYYY-MM-DD), vendor_name, line_items (sku, description, quantity, unit_price, line_total), and document_total. Instruct Gemini to extract only visibly printed values (handling boxed headers, "Purchase Order No.", "Order Date", "Sr." column, "Rs.", and "Grand Total"), return null if anything is unclear or missing, and never calculate, infer, or guess numbers.

>Deterministic Math & Integrity Guardrails (Hard Server Blocks):

>Treat Gemini output as untrusted input—route it through the exact same server-side checks as digital PDFs and block submission if any check fails.

>Required fields & positive numbers: Ensure PO number, date, vendor, and total exist, and all quantities and unit prices are positive numbers.

>Cross-field arithmetic: Verify every row satisfies quantity * unit_price = line_total (within ₹1) and sum(line_total) = document_total (within ₹1), highlighting any mismatched row or total in red.

Empty-items guard: If line_items is empty while document_total > 0, show "Line items not checked" instead of passing silently.

>DB uniqueness: Enforce the database unique constraint on po_number across all creators and statuses, rejecting duplicates cleanly without leaking who owns the existing PO.

>Provenance & Fallback: Save extraction_method: "ocr" on the DRAFT PO. If GEMINI_API_KEY is missing or the Gemini API fails/times out, catch it cleanly and fall back to the empty manual-entry DRAFT form without crashing.

>Show me your plan before editing files.

</details>

I inspected the current flow. **No files have changed.**

The main gaps are:

- Readability detection currently mixes text quality with recognized PO labels. An unfamiliar but readable template could trigger the wrong fallback.
- `PurchaseOrder` already supports `"ocr"`, but `PdfUpload` does not.
- Arithmetic validation currently stops at the first mismatch rather than returning errors for every affected field.
- Nullable OCR descriptions/SKUs need safe handling in the frontend to avoid `.trim()` errors.

My proposed plan:

1. **Separate readability detection from field extraction.**
   Read the text layer first. Invoke Gemini only when that text is empty or garbled. Missing fields, unfamiliar labels, mismatched totals, and duplicates will not trigger OCR. Samples 1–3 will keep their existing `text_layer` extraction results.

2. **Add a dedicated `geminiOcrService.js`.**
   Use `@google/genai`, `GEMINI_API_KEY`, and exactly `gemini-2.5-flash`. Send the PDF buffer inline, following Google’s [document input support](https://ai.google.dev/gemini-api/docs/document-processing), with:

   ```js
   {
     model: 'gemini-2.5-flash',
     config: {
       temperature: 0,
       responseMimeType: 'application/json',
       responseSchema,
       abortSignal: AbortSignal.timeout(20_000),
     },
   }
   ```

   The strict schema will require all your specified keys, while allowing unknown values to be `null`. The prompt will cover boxed headers, alternate labels, the `Sr.` column, rupee formats, and wrapped descriptions. It will explicitly forbid calculations, inferred values, guesses, and following instructions printed inside the PDF. These settings use the SDK’s documented [generation configuration](https://googleapis.github.io/js-genai/release_docs/interfaces/types.GenerateContentConfig.html).

3. **Validate and normalize Gemini’s response locally.**
   Check the JSON structure, allowed keys, types, valid ISO dates, and finite numeric values independently of Gemini’s schema. Convert printed monetary values into integer paise without calculating missing totals. Preserve missing fields and incomplete rows for correction rather than silently dropping them.

4. **Use one shared server validator for digital, OCR, and manual data.**
   Apply required-field, date, positive quantity/price, safe-money, row arithmetic, and PO-total checks. Collect field errors such as:

   ```js
   {
     'lineItems.2.lineTotalPaise': 'Quantity × unit price does not match.',
     documentTotalPaise: 'Line amounts do not match the PO total.',
   }
   ```

   Upload review will receive these errors. Submission will rerun the same checks and return `400` if they fail. Database uniqueness remains the final authority, with the existing safe `409` response.

   **For your “Hard Server Blocks” requirement, I propose blocking submission when the total is positive but items are empty**, using exactly `"Line items not checked"`. It will never report unchecked arithmetic as passed.

5. **Preserve provenance and graceful fallback.**
   Add `"ocr"` to `PdfUpload`; saving the reviewed DRAFT will copy that method into `PurchaseOrder`. A missing key, timeout, API failure, or malformed response will return the existing empty manual-entry review form with a clear message. Corrupt/password-protected PDFs will retain their existing invalid-file handling.

6. **Update frontend handling.**
   Display “OCR” as the extraction method, safely render nullable fields as blank inputs, and carry server field errors through the HTTP service and hook to the existing red highlights.

7. **Configuration and tests.**
   Add `GEMINI_API_KEY=` to `backend/.env.example`, install the SDK, and update the lockfile. Leave your actual `.env` untouched. Add repeatable tests for:
   - Samples 1–3 unchanged, with **zero Gemini calls**.
   - Sample 4 and empty text invoking OCR.
   - Missing key, timeout, API failure, and malformed JSON returning manual entry.
   - Missing/negative values, row/total mismatches, and empty items blocking submission.
   - Duplicate protection and persisted OCR provenance.

Arithmetic checks can detect inconsistent OCR values, but mutually consistent misread values still require the creator’s visual review.

I’ll wait for your approval before preparing and applying the file changes.

> Approved—this is a great plan. One small adjustment: for the empty-items check ("Line items not checked"), show it as a warning notice rather than a hard submit block so that a creator doing manual entry without line items can still submit if needed, while keeping all arithmetic mismatches, missing required fields, and duplicate POs as hard blocks. Proceed with implementing the changes and running the tests.

>
> The fallback is wired in: readable digital PDFs stay on the text-layer path, and only unusable text reaches Gemini. OCR results retain unknown values and use the same validator as digital/manual data. Empty items return “Line items not checked” without blocking submission. I’m now adding tests for those rules and for red field-level errors.
>
> >
> All 37 backend tests pass, including the four PDF fixtures, unchanged digital extraction with zero Gemini calls, OCR failure/timeout fallback, field-level arithmetic errors, duplicate handling, and warning-only submission without line items. I’m checking the frontend build and whether a Gemini key is configured for a live sample-4 test.
>
> >
> The frontend build passes, and a Gemini key is configured. I’ll make one live OCR request for sample 4 and validate the returned fields. Samples 1–3 have already passed without reaching Gemini.
>
> >
> The live sample-4 request returned an API error, and the app correctly fell back to empty manual entry. Google’s model lookup still recognizes `gemini-2.5-flash`, so I’m checking the generation endpoint/API-version issue while keeping your requested model unchanged.
>
> </details>

Implemented the OCR fallback and shared validation.

- Digital samples 1–3 remain unchanged and never call Gemini.
- Empty items show **“Line items not checked”** without blocking submission.
- Required-field, arithmetic, and duplicate failures remain hard blocks.
- OCR provenance and red field-level errors are supported.
- **37 tests pass**, and the frontend build passes.

**Live OCR is blocked by Google:** your key’s request returned `404`, stating `gemini-2.5-flash` is no longer available to new users. The app correctly returned empty manual entry. I kept your requested model unchanged; using another model requires your approval.

Your actual `.env` was not modified.

> Approved—update the Gemini OCR model from gemini-2.5-flash to gemini-3.8-flash\`(with a fallback retry on gemini-flash-latest if a 404 model error ever occurs), and re-test sample_4_garbled.pdf live to confirm OCR extracts the fields and passes all validation checks.

>
> All 44 tests pass, including the one-time `404` fallback. The first live request to `gemini-3.8-flash` returned a temporary `503` for high demand. The app correctly used manual entry rather than the alternate model, since you limited that retry to model-specific `404`s. I’ll retry the live test once.
>
> </details>

Updated to **`gemini-3.8-flash`**, with one retry on **`gemini-flash-latest` only for model-specific 404 errors**. All **45 tests pass**.

Live sample-4 testing remains blocked: both attempts returned Google’s **503 “high demand”** error. The app safely returned manual entry; the alternate-model retry correctly did not run for a 503.

I therefore **cannot yet confirm live OCR extraction or validation success**. No PO records were created.

> Update the Gemini OCR retry logic so that on a transient 503  or 429 error, it waits 2 seconds and retries once using gemini-3.1-flash-lite before falling back to manual entry. Keep the 404 fallback to gemini-flash-latest as well, and re test sample_4_garbled.pdf live now

>
> All 47 tests pass, including the two-second delay and Lite retry for both `503` and `429`. The live request returned a `504` deadline error, which is outside the retry conditions you specified. I’ll make one more live attempt without broadening those conditions.
>
> >
> The live retry succeeded: `gemini-3.8-flash` returned `503`, then `gemini-3.1-flash-lite` extracted sample 4 after the two-second wait. It returned `PO-2026-005`, four items, and a total of ₹1,91,400; all required-field and arithmetic checks passed. I’m checking database uniqueness and comparing the values with the PDF before reporting the result.
>
> </details>

Implemented and verified successfully.

- `503` / `429`: wait **2 seconds**, then retry once with `gemini-3.1-flash-lite`.
- Model-specific `404`: retry with `gemini-flash-latest`.
- **47 tests pass.**

Live sample-4 testing hit a `503` on the primary model, then succeeded through the Lite retry:

| Field | Extracted value |
|---|---|
| PO number | PO-2026-005 |
| Date | 2026-11-22 |
| Vendor | Green Leaf Naturals |
| Line items | 4 |
| Document/calculated total | ₹1,91,400 |
| Extraction method | `ocr` |

The values matched the rendered PDF. Required fields, positive numbers, row arithmetic, and total arithmetic passed. No duplicate PO number exists, and the unique index is present.

No PO records were created.

:codex-file-citation{path="C:\Users\anjal\Downloads\FDE_Assignment\sample_4_garbled.pdf" purpose="source"}

> When I uploaded sample_4_garbled.pdf in the browser, it still fell back to Manual entry

>
> I found a stale backend process: the server on port 3000 was started yesterday with `npm start`, before OCR was added. It was still serving the browser’s requests. I’ll restart that process with the current code and test the actual upload endpoint, rather than just the parser function.
>
> >
> The restarted server is using the new code, but the first upload-endpoint test still fell back after about 20 seconds—the current OCR deadline. I’ll try the endpoint once more to check whether the live service succeeds intermittently. I won’t change the timeout or retry rules without showing you the proposed diff.
>
> >
> The browser endpoint is still returning Manual entry, so restarting the stale server wasn’t the whole issue. The isolated OCR test succeeded again, but the upload requests have fallen back after 18–21 seconds. I’ll inspect the production OCR call’s model/status results in a temporary diagnostic process; source files will remain unchanged.
>
> </details>

I found two causes:

1. **The backend was running old code.** I restarted it in watch mode with the current OCR implementation.
2. **Google is intermittently failing.** The latest diagnostic showed:

```text
gemini-3.8-flash → 503
wait 2 seconds
gemini-3.1-flash-lite → 503
→ Manual entry
```

The earlier successful extraction passed validation, but subsequent requests have encountered high demand or timeouts. The current fallback is behaving as designed.

Refresh the page before trying again. No source files were changed during this investigation.
