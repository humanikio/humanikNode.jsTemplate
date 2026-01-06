/**
 * HMAC Signer
 *
 * Signs requests with HMAC-SHA256 using the project secret.
 * This prevents unauthorized requests to Supabase Edge Functions.
 */

import { createHmac } from 'crypto';

export interface SignedPayload<T> {
  payload: T;
  timestamp: number;
  signature: string;
}

/**
 * Get the project secret from environment.
 * Throws if not configured.
 */
export function getProjectSecret(): string {
  const secret = process.env.ZYLO_PROJECT_SECRET;
  if (!secret) {
    throw new Error(
      '[Zylo SDK] ZYLO_PROJECT_SECRET environment variable is not set. ' +
      'This is required for auth operations.'
    );
  }
  return secret;
}

/**
 * Sign a payload with HMAC-SHA256.
 *
 * @param payload - The data to sign
 * @param secret - The project secret
 * @returns Signed payload with timestamp and signature
 */
export function signPayload<T>(payload: T, secret: string): SignedPayload<T> {
  const timestamp = Date.now();
  const message = `${timestamp}.${JSON.stringify(payload)}`;

  const signature = createHmac('sha256', secret)
    .update(message)
    .digest('hex');

  return {
    payload,
    timestamp,
    signature,
  };
}

/**
 * Create a signed request body for auth operations.
 *
 * @param action - The auth action (signup, signin, etc.)
 * @param payload - The request payload
 * @returns Object ready to send to Edge Function
 */
export function createSignedRequest<T>(
  action: string,
  payload: T
): { action: string } & SignedPayload<T> {
  const secret = getProjectSecret();
  const signed = signPayload(payload, secret);

  return {
    action,
    ...signed,
  };
}
