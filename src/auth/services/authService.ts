/**
 * Auth Service
 *
 * Service layer for authentication operations.
 * Wraps the @zylo/sdk authServer functions for use in controllers.
 */

import { authServer } from '@zylo/sdk';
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
} from '@zylo/sdk-shared';

/**
 * Auth service that wraps SDK auth functions.
 *
 * This service provides a clean interface for the controller layer
 * and allows for additional business logic if needed.
 */
export const authService = {
  /**
   * Register a new user.
   *
   * @param data - Sign up request data (email, password, optional metadata)
   * @returns Sign up response with session or error
   */
  async signUp(data: SignUpRequest): Promise<SignUpResponse> {
    return authServer.signUp(data);
  },

  /**
   * Authenticate an existing user.
   *
   * @param data - Sign in request data (email, password)
   * @returns Sign in response with session or error
   */
  async signIn(data: SignInRequest): Promise<SignInResponse> {
    return authServer.signIn(data);
  },

  /**
   * Sign out a user and invalidate their session.
   *
   * @param data - Sign out request data (accessToken)
   * @returns Sign out response
   */
  async signOut(data: SignOutRequest): Promise<SignOutResponse> {
    return authServer.signOut(data);
  },

  /**
   * Refresh an access token using a refresh token.
   *
   * @param data - Refresh token request data (refreshToken)
   * @returns Refresh token response with new session or error
   */
  async refreshToken(data: RefreshTokenRequest): Promise<RefreshTokenResponse> {
    return authServer.refreshToken(data);
  },

  /**
   * Request a password reset email.
   *
   * @param data - Reset password request data (email)
   * @returns Reset password response
   */
  async resetPassword(data: ResetPasswordRequest): Promise<ResetPasswordResponse> {
    return authServer.resetPassword(data);
  },

  /**
   * Verify a JWT access token.
   *
   * @param token - The JWT access token to verify
   * @returns The session if valid
   * @throws AuthError if token is invalid or expired
   */
  async verifyToken(token: string): Promise<ZyloAuthSession> {
    return authServer.verifyToken({ token });
  },
};

export type AuthService = typeof authService;
