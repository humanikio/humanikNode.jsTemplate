/**
 * Auth Module - @zylo/sdk
 *
 * Server-side authentication functionality.
 * Provides HMAC-signed auth operations via Supabase Edge Functions.
 */

import type {
  SignUpRequest,
  SignUpResponse,
  SignInRequest,
  SignInResponse,
  SignOutRequest,
  SignOutResponse,
  RefreshTokenRequest,
  RefreshTokenResponse,
  ResetPasswordRequest,
  ResetPasswordResponse,
  ZyloAuthSession,
  ZyloAppUser,
} from '@zylo/sdk-shared';
import { AuthError } from '@zylo/sdk-shared';
import { callEdgeFunction } from './internal/index.js';

// Re-export internal utilities for advanced use cases
export { signPayload, createSignedRequest, getProjectSecret } from './internal/index.js';

// Middleware for protecting routes
export {
  withAuth,
  verifyAuth,
  type AuthContext,
  type AuthenticatedHandler,
  type WithAuthOptions,
} from './middleware/index.js';

// ============================================================
// Types
// ============================================================

export interface VerifyTokenOptions {
  token: string;
  checkRevoked?: boolean;
}

// ============================================================
// Auth Server Module
// ============================================================

/**
 * Server-side authentication operations.
 *
 * These functions are designed to be called from API routes/handlers.
 * They communicate with Supabase Edge Functions using HMAC-signed requests.
 *
 * @example
 * ```ts
 * import { authServer } from '@zylo/sdk';
 *
 * // In your API route (e.g., Next.js App Router)
 * export async function POST(request: Request) {
 *   const { email, password } = await request.json();
 *   const result = await authServer.signUp({ email, password });
 *   return Response.json(result);
 * }
 * ```
 */
export const authServer = {
  /**
   * Sign up a new user.
   *
   * Creates a new user in Supabase Auth with project_id in app_metadata.
   */
  async signUp(request: SignUpRequest): Promise<SignUpResponse> {
    const response = await callEdgeFunction<SignUpRequest, { session: ZyloAuthSession }>(
      'signup',
      request
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error,
      };
    }

    return {
      success: true,
      session: response.data?.session,
    };
  },

  /**
   * Sign in an existing user.
   *
   * Authenticates user credentials and returns a session.
   */
  async signIn(request: SignInRequest): Promise<SignInResponse> {
    const response = await callEdgeFunction<SignInRequest, { session: ZyloAuthSession }>(
      'signin',
      request
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error,
      };
    }

    return {
      success: true,
      session: response.data?.session,
    };
  },

  /**
   * Sign out a user.
   *
   * Invalidates the user's session.
   */
  async signOut(request: SignOutRequest): Promise<SignOutResponse> {
    const response = await callEdgeFunction<SignOutRequest, void>(
      'signout',
      request
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error,
      };
    }

    return { success: true };
  },

  /**
   * Refresh an access token.
   *
   * Uses the refresh token to get a new access token.
   */
  async refreshToken(request: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    const response = await callEdgeFunction<RefreshTokenRequest, { session: ZyloAuthSession }>(
      'refresh',
      request
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error,
      };
    }

    return {
      success: true,
      session: response.data?.session,
    };
  },

  /**
   * Request a password reset email.
   */
  async resetPassword(request: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    const response = await callEdgeFunction<ResetPasswordRequest, void>(
      'reset-password',
      request
    );

    if (!response.success) {
      return {
        success: false,
        error: response.error,
      };
    }

    return { success: true };
  },

  /**
   * Verify a JWT token.
   *
   * Validates the token and returns the user information.
   * Use this to authenticate API requests.
   */
  async verifyToken(options: VerifyTokenOptions): Promise<ZyloAuthSession> {
    const response = await callEdgeFunction<VerifyTokenOptions, { session: ZyloAuthSession }>(
      'verify',
      options
    );

    if (!response.success || !response.data?.session) {
      throw new AuthError(
        response.error?.message || 'Invalid or expired token',
        response.error?.code || 'INVALID_TOKEN'
      );
    }

    return response.data.session;
  },

  /**
   * Get user by ID.
   *
   * Retrieves user information by their ID.
   */
  async getUser(userId: string): Promise<ZyloAppUser | null> {
    const response = await callEdgeFunction<{ userId: string }, { user: ZyloAppUser | null }>(
      'get-user',
      { userId }
    );

    if (!response.success) {
      throw new AuthError(
        response.error?.message || 'Failed to get user',
        response.error?.code || 'SERVER_ERROR'
      );
    }

    return response.data?.user ?? null;
  },

  /**
   * Get user by email.
   *
   * Retrieves user information by their email address.
   */
  async getUserByEmail(email: string): Promise<ZyloAppUser | null> {
    const response = await callEdgeFunction<{ email: string }, { user: ZyloAppUser | null }>(
      'get-user-by-email',
      { email }
    );

    if (!response.success) {
      throw new AuthError(
        response.error?.message || 'Failed to get user',
        response.error?.code || 'SERVER_ERROR'
      );
    }

    return response.data?.user ?? null;
  },
};

// Legacy export for backwards compatibility
// TODO: Remove in next major version
export const auth = authServer;
