/**
 * Auth Implementation Documentation
 *
 * This file documents how auth should be implemented in Zylo applications.
 * It serves as a reference for both developers and the Phoenix-4 agent system.
 */

export const AUTH_DOCS = {
  /**
   * Overview of the auth system
   */
  overview: `
# Zylo Auth System

Zylo uses Supabase Auth with per-project HMAC signing for secure multi-tenant authentication.

## Architecture

1. **Frontend SDK** (@zylo/sdk-react)
   - Provides authService for auth operations (signIn, signUp, signOut, etc.)
   - Optional ZyloProvider for React context/state management
   - Manages session in localStorage with auto-refresh

2. **Backend SDK** (@zylo/sdk)
   - Signs requests with HMAC-SHA256 using project_secret
   - Provides authServer for server-side auth operations
   - Provides requireAuth middleware for route protection

3. **Supabase Edge Functions**
   - Verifies HMAC signatures
   - Creates users with project_id in app_metadata
   - Returns JWT tokens for authentication

## Security Model

- Each project has a unique project_secret
- All auth requests are HMAC-signed to prevent spoofing
- JWTs contain project_id in app_metadata for RLS
- Tokens are never exposed to the client directly from Supabase

## Environment Variables Summary

### Backend (.env)
\`\`\`
ZYLO_PROJECT_ID=<project-id>
ZYLO_PROJECT_SECRET=<from-firestore-secrets>
SUPABASE_URL=<supabase-project-url>
SUPABASE_ANON_KEY=<supabase-anon-key>
\`\`\`

### Frontend (.env.local)
\`\`\`
NEXT_PUBLIC_API_URL=<backend-api-url>
NEXT_PUBLIC_PROJECT_ID=<project-id>
\`\`\`
`,

  /**
   * Backend implementation guide
   */
  backendImplementation: `
# Backend Auth Implementation

## Required Environment Variables

\`\`\`
ZYLO_PROJECT_ID=<project-id>
ZYLO_PROJECT_SECRET=<from-firestore-secrets>
SUPABASE_URL=<supabase-project-url>
SUPABASE_ANON_KEY=<supabase-anon-key>
\`\`\`

## Built-in Auth Endpoints

The backend boilerplate provides these endpoints out of the box:

| Endpoint | Method | Description |
|----------|--------|-------------|
| /api/v1/auth/signup | POST | Register new user |
| /api/v1/auth/signin | POST | Authenticate user |
| /api/v1/auth/signout | POST | Invalidate session |
| /api/v1/auth/refresh | POST | Refresh access token |
| /api/v1/auth/reset-password | POST | Request password reset |
| /api/v1/auth/session | GET | Verify current session |

## Auth Controllers

The auth controller calls @zylo/sdk directly:

\`\`\`typescript
// src/auth/controllers/authController.ts
import { authServer } from '@zylo/sdk';

export async function signIn(req: Request, res: Response) {
  const { email, password } = req.body;
  const result = await authServer.signIn({ email, password });
  res.json(result);
}
\`\`\`

## Protecting Custom Routes

Use requireAuth middleware for protected routes:

\`\`\`typescript
import { requireAuth } from '../middleware/requireAuth.js';

router.get('/api/items', requireAuth, async (req, res) => {
  const { zyloUser, supabase } = req.auth!;

  // RLS-authenticated Supabase client
  const { data } = await supabase.from('items').select('*');

  res.json({ success: true, data });
});
\`\`\`

## How requireAuth Works

1. Extracts JWT from Authorization header
2. Verifies JWT signature using Supabase client
3. Extracts project_id from app_metadata claim
4. Compares to ZYLO_PROJECT_ID env var
5. Attaches auth context to req.auth
`,

  /**
   * Frontend implementation guide
   */
  frontendImplementation: `
# Frontend Auth Implementation

## Required Environment Variables

\`\`\`
NEXT_PUBLIC_API_URL=<backend-api-url>
NEXT_PUBLIC_PROJECT_ID=<project-id>
\`\`\`

## Option 1: Direct Service Usage (Simple)

Use authService directly without React context:

\`\`\`typescript
import { authService, configureAuth } from '@zylo/sdk-react';

// Configure API URL (optional - defaults to env var or relative URLs)
configureAuth({ apiUrl: 'https://api.myapp.com' });

// Sign in
const session = await authService.signIn(email, password);

// Sign up
const session = await authService.signUp(email, password, { displayName: 'John' });

// Sign out
await authService.signOut();

// Check auth state
const isLoggedIn = authService.isAuthenticated();
const token = authService.getAccessToken();
\`\`\`

## Option 2: React Context (for Reactive State)

Use ZyloProvider and useAuthContext for reactive state:

\`\`\`tsx
// app/layout.tsx
import { ZyloProvider } from '@zylo/sdk-react';

const config = {
  projectId: process.env.NEXT_PUBLIC_PROJECT_ID!,
  environment: 'development',
  features: { auth: { enabled: true } }
};

export default function RootLayout({ children }) {
  return (
    <ZyloProvider config={config}>
      {children}
    </ZyloProvider>
  );
}

// In components:
import { useAuthContext } from '@zylo/sdk-react';

function Profile() {
  const { user, isLoading, signOut } = useAuthContext();

  if (isLoading) return <Spinner />;
  if (!user) return <Redirect to="/login" />;

  return (
    <div>
      <p>Hello {user.email}</p>
      <button onClick={signOut}>Sign Out</button>
    </div>
  );
}
\`\`\`

## Building Login/Signup Forms

Create your own forms using authService or useAuthContext:

\`\`\`tsx
// app/login/page.tsx
'use client';
import { useState } from 'react';
import { authService } from '@zylo/sdk-react';
import { useRouter } from 'next/navigation';

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      await authService.signIn(email, password);
      router.push('/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed');
    } finally {
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit}>
      <input
        type="email"
        value={email}
        onChange={(e) => setEmail(e.target.value)}
        placeholder="Email"
        required
      />
      <input
        type="password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
        placeholder="Password"
        required
      />
      {error && <p className="error">{error}</p>}
      <button type="submit" disabled={loading}>
        {loading ? 'Signing in...' : 'Sign In'}
      </button>
    </form>
  );
}
\`\`\`

## Session Storage

The SDK automatically handles session storage:

- Session stored in localStorage under \`zylo_session\`
- Access token stored under \`zylo_access_token\`
- Refresh token stored under \`zylo_refresh_token\`
- Auto-refresh occurs when session is within 5 minutes of expiry

## Making Authenticated API Calls

\`\`\`typescript
import { authService } from '@zylo/sdk-react';

async function fetchProtectedData() {
  const response = await fetch('/api/items', {
    headers: {
      Authorization: \`Bearer \${authService.getAccessToken()}\`,
    },
  });
  return response.json();
}
\`\`\`
`,

  /**
   * Complete auth flow diagram
   */
  authFlowDiagram: `
# Complete Auth Flow

## Sign Up / Sign In Flow

\`\`\`
┌─────────────┐     ┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│  Frontend   │────▶│   Backend   │────▶│ Edge Func   │
│             │     │ authService │     │  authServer │     │ (Supabase)  │
└─────────────┘     └─────────────┘     └─────────────┘     └─────────────┘
      │                    │                   │                   │
      │ 1. Submit form     │                   │                   │
      │───────────────────▶│                   │                   │
      │                    │ 2. POST /api/auth │                   │
      │                    │───────────────────▶                   │
      │                    │                   │ 3. HMAC sign      │
      │                    │                   │───────────────────▶
      │                    │                   │                   │
      │                    │                   │ 4. Verify HMAC,   │
      │                    │                   │    create user,   │
      │                    │                   │    return JWT     │
      │                    │                   │◀───────────────────
      │                    │ 5. Return JWT     │                   │
      │                    │◀───────────────────                   │
      │ 6. Store in        │                   │                   │
      │    localStorage    │                   │                   │
      │◀───────────────────│                   │                   │
\`\`\`

## Protected API Call Flow

\`\`\`
┌─────────────┐     ┌─────────────┐     ┌─────────────┐
│   Browser   │────▶│  Frontend   │────▶│   Backend   │
│             │     │             │     │ requireAuth │
└─────────────┘     └─────────────┘     └─────────────┘
      │                    │                   │
      │ 1. API call with   │                   │
      │    Bearer token    │                   │
      │───────────────────▶│                   │
      │                    │ 2. Forward to API │
      │                    │───────────────────▶
      │                    │                   │
      │                    │ 3. requireAuth:   │
      │                    │   - Verify JWT    │
      │                    │   - Check project │
      │                    │   - Call handler  │
      │                    │                   │
      │                    │ 4. Return data    │
      │                    │◀───────────────────
      │ 5. Display data    │                   │
      │◀───────────────────│                   │
\`\`\`

Key points:
- Frontend calls backend API (not Edge Function directly)
- Edge Function only used for JWT minting (signup/signin)
- Protected routes use LOCAL JWT verification (no network call)
- project_id in JWT app_metadata prevents cross-project access
`,
} as const;
