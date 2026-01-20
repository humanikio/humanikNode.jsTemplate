/**
 * Supabase Edge Function Client
 *
 * Handles communication with Supabase Edge Functions for auth operations.
 */

import type { AuthErrorResponse, AuthErrorCode } from '@zylo/sdk-shared';
import { createSignedRequest } from './hmacSigner.js';

/**
 * Get the Zylo Auth Edge Function URL.
 * Prefers explicit ZYLO_AUTH_FUNCTION_URL, falls back to constructing from SUPABASE_URL.
 */
function getEdgeFunctionUrl(): string {
  const explicitUrl = process.env.ZYLO_AUTH_FUNCTION_URL;
  if (explicitUrl) {
    return explicitUrl;
  }

  const supabaseUrl = process.env.SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error(
      '[Zylo SDK] Either ZYLO_AUTH_FUNCTION_URL or SUPABASE_URL environment variable is required. ' +
      'Set ZYLO_AUTH_FUNCTION_URL for explicit Edge Function URL.'
    );
  }
  return `${supabaseUrl}/functions/v1/zylo-auth`;
}

/**
 * Get the Supabase anon key for Edge Function calls.
 *
 * NOTE: Edge Functions require the legacy JWT anon key (eyJ...).
 * The new sb_publishable_... format does NOT work with Edge Functions yet.
 */
function getAnonKey(): string {
  const anonKey = process.env.SUPABASE_ANON_KEY;
  if (anonKey) {
    return anonKey;
  }

  throw new Error(
    '[Zylo SDK] SUPABASE_ANON_KEY environment variable is not set. ' +
    'Edge Functions require the legacy JWT anon key (eyJ... format). ' +
    'Get this from Supabase Dashboard > Settings > API > anon public key.'
  );
}

/**
 * Get the project ID from environment.
 */
function getProjectId(): string {
  const projectId = process.env.ZYLO_PROJECT_ID;
  if (!projectId) {
    throw new Error(
      '[Zylo SDK] ZYLO_PROJECT_ID environment variable is not set. ' +
      'This is required for auth operations.'
    );
  }
  return projectId;
}

export interface EdgeFunctionResponse<T> {
  success: boolean;
  data?: T;
  error?: AuthErrorResponse;
}

/**
 * Call a Supabase Edge Function with HMAC-signed payload.
 *
 * @param action - The auth action (signup, signin, etc.)
 * @param payload - The request payload
 * @returns Response from Edge Function
 */
export async function callEdgeFunction<TPayload, TResponse>(
  action: string,
  payload: TPayload
): Promise<EdgeFunctionResponse<TResponse>> {
  const edgeFunctionUrl = getEdgeFunctionUrl();
  const anonKey = getAnonKey();
  const projectId = getProjectId();

  const payloadWithProject = {
    ...payload,
    projectId,
  };

  const signedRequest = createSignedRequest(action, payloadWithProject);

  try {
    const response = await fetch(edgeFunctionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify(signedRequest),
    });

    const data = await response.json() as { error?: { code?: string; message?: string; details?: Record<string, unknown> } };

    if (!response.ok) {
      return {
        success: false,
        error: {
          code: (data.error?.code || 'SERVER_ERROR') as AuthErrorCode,
          message: data.error?.message || 'An unexpected error occurred',
          details: data.error?.details,
        },
      };
    }

    const responseData = (data as { data?: TResponse }).data;

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error';
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message,
      },
    };
  }
}
