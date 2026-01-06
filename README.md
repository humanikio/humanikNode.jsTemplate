# Zylo Backend Boilerplate

Express + TypeScript backend with multi-tenant authentication via Supabase.

## Quick Start

```bash
# Install dependencies (builds SDK packages automatically)
pnpm install

# Copy environment file
cp .env.example .env

# Development (auto-reload)
pnpm dev

# Production build
pnpm build
pnpm start
```

## Architecture

This is a **pnpm workspace monorepo** containing:

```
├── packages/
│   ├── sdk/              # @zylo/sdk - Backend auth, middleware, rate limiting
│   └── sdk-shared/       # @zylo/sdk-shared - Shared types (frontend + backend)
├── src/
│   ├── auth/             # Auth routes and controllers
│   ├── config/           # Express app configuration
│   ├── middleware/       # Express middleware (requireAuth wrapper)
│   └── routes/           # API routes
└── package.json
```

## SDK Packages

### @zylo/sdk

Backend SDK providing:

- **Auth Functions**: `signUp`, `signIn`, `verifySession`, `refreshToken`
- **Auth Middleware**: `withAuth`, `verifyAuth` for protecting routes
- **Rate Limiting**: `authRateLimit`, `apiRateLimit`, `strictRateLimit`

### @zylo/sdk-shared

Shared types between frontend and backend:

- `ZyloAppUser`, `ZyloAuthSession` - Auth types
- `ZyloApiResponse` - Standard API response format
- `ZyloError`, `AuthError` - Error classes

## Authentication System

### Security Model

1. **JWT Minting**: Tokens are only minted by Supabase Edge Functions via HMAC-signed requests
2. **JWT Verification**: `supabase.auth.getUser(token)` verifies signature was signed by Supabase
3. **Project Isolation**: `project_id` in JWT `app_metadata` must match `ZYLO_PROJECT_ID` env var
4. **RLS Support**: Authenticated Supabase client passes JWT so RLS policies work

### Protecting Routes

```typescript
import { requireAuth } from './middleware/requireAuth.js';

// Protected endpoint
router.get('/api/items', requireAuth, async (req, res) => {
  const { zyloUser, projectId, supabase } = req.auth!;

  // supabase client is RLS-authenticated
  // RLS policies can use: auth.jwt() -> 'app_metadata' ->> 'project_id'
  const { data } = await supabase.from('items').select('*');

  res.json({ success: true, data });
});
```

### Auth Context

The `requireAuth` middleware attaches to `req.auth`:

```typescript
interface AuthContext {
  user: User;              // Supabase User object
  zyloUser: ZyloAppUser;   // Formatted user with projectId
  projectId: string;       // Verified project ID
  supabase: SupabaseClient; // RLS-authenticated client
}
```

## Rate Limiting

Built-in rate limiters from `@zylo/sdk`:

| Preset | Window | Max | Use Case |
|--------|--------|-----|----------|
| `authRateLimit` | 15 min | 10 | Login, signup, password reset |
| `apiRateLimit` | 1 min | 100 | General API endpoints |
| `strictRateLimit` | 1 min | 5 | Sensitive operations |

```typescript
import { authRateLimit, apiRateLimit, strictRateLimit, rateLimit } from '@zylo/sdk';

// Use presets
router.post('/auth/signin', authRateLimit, signIn);
router.get('/api/products', apiRateLimit, getProducts);

// Custom rate limit
const customLimit = rateLimit({ windowMs: 60000, max: 20 });
router.post('/api/action', customLimit, handleAction);
```

Response when rate limited (HTTP 429):

```json
{
  "success": false,
  "error": {
    "code": "RATE_LIMITED",
    "message": "Too many requests. Please try again later.",
    "retryAfter": 45
  }
}
```

## Environment Variables

```env
# Supabase
SUPABASE_URL=https://your-project.supabase.co
SUPABASE_ANON_KEY=your-anon-key

# Zylo Project
ZYLO_PROJECT_ID=your-project-uuid

# Server
PORT=3001
NODE_ENV=development
```

## Auth Endpoints

Pre-built endpoints in `src/auth/routes/authRoutes.ts`:

| Method | Path | Rate Limit | Description |
|--------|------|------------|-------------|
| POST | `/auth/signup` | 10/15min | Register new user |
| POST | `/auth/signin` | 10/15min | Authenticate user |
| POST | `/auth/signout` | 10/15min | Invalidate session |
| POST | `/auth/refresh` | 100/min | Refresh access token |
| POST | `/auth/reset-password` | 10/15min | Password reset email |
| GET | `/auth/session` | 100/min | Verify current session |

## RLS Policies

The SDK provides an RLS-compatible Supabase client. Example policies:

```sql
-- Scope data to project
CREATE POLICY "Users can only access their project's data"
ON items FOR ALL
USING (project_id = (auth.jwt() -> 'app_metadata' ->> 'project_id')::uuid);

-- Scope data to user
CREATE POLICY "Users can only access their own data"
ON user_data FOR ALL
USING (user_id = auth.uid());
```

## Build System

The workspace ensures SDK packages are built before the main app:

```bash
pnpm build    # Runs: pnpm -r build && tsc
              # 1. Builds @zylo/sdk-shared
              # 2. Builds @zylo/sdk
              # 3. Builds main backend
```

For development, SDK packages are linked via `workspace:*`:

```json
{
  "dependencies": {
    "@zylo/sdk": "workspace:*",
    "@zylo/sdk-shared": "workspace:*"
  }
}
```

## Frontend Integration

This backend works with `@zylo/sdk-react` in the frontend:

- **authService** calls the fixed `/auth/*` endpoints
- **authenticatedClient** calls custom protected routes with automatic JWT injection

See the frontend boilerplate for React/Next.js integration.

## Adding Custom Routes

1. Create route file:

```typescript
// src/routes/products.ts
import { Router } from 'express';
import { apiRateLimit } from '@zylo/sdk';
import { requireAuth } from '../middleware/requireAuth.js';

const router = Router();

router.get('/', apiRateLimit, requireAuth, async (req, res) => {
  const { supabase, projectId } = req.auth!;

  const { data, error } = await supabase
    .from('products')
    .select('*');

  if (error) {
    return res.status(500).json({ success: false, error: { code: 'DB_ERROR', message: error.message } });
  }

  res.json({ success: true, data });
});

export default router;
```

2. Register in `src/routes/index.ts`:

```typescript
import productRoutes from './products.js';
router.use('/products', productRoutes);
```
