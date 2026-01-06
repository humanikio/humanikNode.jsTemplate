/**
 * withAuth Middleware
 *
 * Protects API routes by verifying JWT tokens and checking project_id claims.
 * Uses Supabase client to verify token legitimacy (signature verification).
 *
 * ## Security Model
 *
 * 1. JWT signature verified by Supabase client (proves token was signed by Supabase)
 * 2. project_id claim extracted from app_metadata
 * 3. Compared against ZYLO_PROJECT_ID env var (proves user belongs to THIS project)
 *
 * If either check fails → 401 Unauthorized
 *
 * ## RLS-Compatible Supabase Client
 *
 * The `context.supabase` client is authenticated with the user's JWT.
 * This means RLS policies can access the user's claims:
 *
 * ```sql
 * -- Example RLS policy using project_id from JWT
 * CREATE POLICY "Users can only access their project's data"
 * ON some_table FOR ALL
 * USING (project_id = (auth.jwt() -> 'app_metadata' ->> 'project_id')::uuid);
 *
 * -- Example RLS policy using user_id
 * CREATE POLICY "Users can only access their own data"
 * ON user_data FOR ALL
 * USING (user_id = auth.uid());
 * ```
 *
 * ## Usage
 *
 * ```typescript
 * router.get('/api/items', requireAuth, async (req, res) => {
 *   const { supabase, projectId } = req.auth!;
 *
 *   // This query respects RLS - only returns rows where
 *   // project_id matches the JWT's app_metadata.project_id
 *   const { data, error } = await supabase
 *     .from('items')
 *     .select('*');
 *
 *   res.json({ success: true, data });
 * });
 * ```
 */

import { createClient, SupabaseClient, User } from '@supabase/supabase-js';
import type { ZyloAppUser } from '@zylo/sdk-shared';

// ============================================================
// Types
// ============================================================

/**
 * Authenticated request context passed to handler
 */
export interface AuthContext {
  /** The authenticated Supabase user */
  user: User;
  /** The Zylo app user (formatted from Supabase user) */
  zyloUser: ZyloAppUser;
  /** The verified project ID */
  projectId: string;
  /** The Supabase client (authenticated) */
  supabase: SupabaseClient;
}

/**
 * Handler function that receives authenticated context
 */
export type AuthenticatedHandler = (
  request: Request,
  context: AuthContext
) => Promise<Response> | Response;

/**
 * Options for withAuth middleware
 */
export interface WithAuthOptions {
  /** Custom error response for unauthorized requests */
  onUnauthorized?: (reason: string) => Response;
}

// ============================================================
// Internal Helpers
// ============================================================

/**
 * Get required environment variables
 */
function getEnvConfig() {
  const supabaseUrl = process.env.SUPABASE_URL;
  const supabaseAnonKey = process.env.SUPABASE_ANON_KEY;
  const projectId = process.env.ZYLO_PROJECT_ID;

  if (!supabaseUrl) {
    throw new Error('[Zylo SDK] SUPABASE_URL environment variable is required');
  }
  if (!supabaseAnonKey) {
    throw new Error('[Zylo SDK] SUPABASE_ANON_KEY environment variable is required');
  }
  if (!projectId) {
    throw new Error('[Zylo SDK] ZYLO_PROJECT_ID environment variable is required');
  }

  return { supabaseUrl, supabaseAnonKey, projectId };
}

/**
 * Extract Bearer token from Authorization header
 */
function extractToken(request: Request): string | null {
  const authHeader = request.headers.get('Authorization');
  if (!authHeader?.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7); // Remove "Bearer " prefix
}

/**
 * Convert Supabase User to ZyloAppUser
 */
function toZyloUser(user: User, projectId: string): ZyloAppUser {
  return {
    id: user.id,
    email: user.email || '',
    displayName: user.user_metadata?.display_name || user.user_metadata?.name,
    photoURL: user.user_metadata?.avatar_url,
    emailVerified: !!user.email_confirmed_at,
    projectId,
    createdAt: user.created_at,
    updatedAt: user.updated_at || user.created_at,
    metadata: user.user_metadata,
  };
}

/**
 * Create default 401 response
 */
function createUnauthorizedResponse(reason: string): Response {
  return new Response(
    JSON.stringify({
      success: false,
      error: {
        code: 'UNAUTHORIZED',
        message: reason,
      },
    }),
    {
      status: 401,
      headers: { 'Content-Type': 'application/json' },
    }
  );
}

// ============================================================
// withAuth Middleware
// ============================================================

/**
 * Protect an API route with JWT authentication.
 *
 * Verifies the JWT token using Supabase client and checks that the
 * project_id claim in the token matches the ZYLO_PROJECT_ID env var.
 *
 * @example
 * ```typescript
 * // app/api/protected/route.ts (Next.js App Router)
 * import { withAuth } from '@zylo/sdk';
 *
 * export const GET = withAuth(async (request, { user, zyloUser, projectId }) => {
 *   // user is guaranteed to be authenticated and belong to this project
 *   return Response.json({
 *     message: `Hello ${zyloUser.email}`,
 *     projectId,
 *   });
 * });
 * ```
 *
 * @example
 * ```typescript
 * // With custom unauthorized handler
 * export const GET = withAuth(
 *   async (request, { user }) => {
 *     return Response.json({ data: 'protected' });
 *   },
 *   {
 *     onUnauthorized: (reason) => {
 *       return new Response('Nope', { status: 401 });
 *     },
 *   }
 * );
 * ```
 */
export function withAuth(
  handler: AuthenticatedHandler,
  options: WithAuthOptions = {}
): (request: Request) => Promise<Response> {
  const { onUnauthorized = createUnauthorizedResponse } = options;

  return async (request: Request): Promise<Response> => {
    // Get environment config
    const { supabaseUrl, supabaseAnonKey, projectId: envProjectId } = getEnvConfig();

    // Extract token from Authorization header
    const token = extractToken(request);
    if (!token) {
      return onUnauthorized('Missing or invalid Authorization header');
    }

    // Create Supabase client for token verification (uses anon key)
    const verifyClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Verify JWT with Supabase (this checks signature validity)
    const { data: { user }, error } = await verifyClient.auth.getUser(token);

    if (error || !user) {
      return onUnauthorized(error?.message || 'Invalid or expired token');
    }

    // Extract project_id from app_metadata
    const tokenProjectId = user.app_metadata?.project_id;

    if (!tokenProjectId) {
      return onUnauthorized('Token missing project_id claim');
    }

    // Verify project_id matches this project's env var
    if (tokenProjectId !== envProjectId) {
      // This prevents users from Project A accessing Project B's API
      return onUnauthorized('Token not valid for this project');
    }

    // Create RLS-authenticated Supabase client
    // This client passes the user's JWT so RLS policies can access auth.jwt() and auth.uid()
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    // Build authenticated context
    const context: AuthContext = {
      user,
      zyloUser: toZyloUser(user, envProjectId),
      projectId: envProjectId,
      supabase,
    };

    // Call the protected handler
    return handler(request, context);
  };
}

/**
 * Standalone function to verify a token without middleware wrapper.
 * Useful for custom middleware implementations.
 *
 * Returns an RLS-compatible Supabase client that passes the user's JWT,
 * allowing RLS policies to access `auth.jwt()` and `auth.uid()`.
 *
 * @example
 * ```typescript
 * import { verifyAuth } from '@zylo/sdk';
 *
 * const result = await verifyAuth(token);
 * if (!result.success) {
 *   return Response.json({ error: result.error }, { status: 401 });
 * }
 *
 * // Use the authenticated client for RLS-protected queries
 * const { data } = await result.supabase
 *   .from('items')
 *   .select('*'); // RLS filters by project_id automatically
 * ```
 */
export async function verifyAuth(token: string): Promise<
  | { success: true; user: User; zyloUser: ZyloAppUser; projectId: string; supabase: SupabaseClient }
  | { success: false; error: string }
> {
  try {
    const { supabaseUrl, supabaseAnonKey, projectId: envProjectId } = getEnvConfig();

    // Create client for token verification
    const verifyClient = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const { data: { user }, error } = await verifyClient.auth.getUser(token);

    if (error || !user) {
      return { success: false, error: error?.message || 'Invalid token' };
    }

    const tokenProjectId = user.app_metadata?.project_id;

    if (!tokenProjectId) {
      return { success: false, error: 'Token missing project_id claim' };
    }

    if (tokenProjectId !== envProjectId) {
      return { success: false, error: 'Token not valid for this project' };
    }

    // Create RLS-authenticated client with user's JWT
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      },
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    return {
      success: true,
      user,
      zyloUser: toZyloUser(user, envProjectId),
      projectId: envProjectId,
      supabase,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Verification failed',
    };
  }
}
