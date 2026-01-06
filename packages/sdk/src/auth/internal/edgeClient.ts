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
  // Prefer explicit URL if set
  const explicitUrl = process.env.ZYLO_AUTH_FUNCTION_URL;
  if (explicitUrl) {
    return explicitUrl;
  }

  // Fall back to constructing from SUPABASE_URL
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
  // Edge Functions require the legacy JWT anon key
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

  console.log(`[Zylo SDK] Calling Edge Function: ${action}`);
  console.log(`[Zylo SDK] URL: ${edgeFunctionUrl}`);
  console.log(`[Zylo SDK] Project ID: ${projectId}`);
  console.log(`[Zylo SDK] Auth Key (first 20 chars): ${anonKey.substring(0, 20)}...`);

  // Add projectId to payload
  const payloadWithProject = {
    ...payload,
    projectId,
  };

  // Create signed request
  const signedRequest = createSignedRequest(action, payloadWithProject);

  try {
    console.log(`[Zylo SDK] Sending request...`);
    const response = await fetch(edgeFunctionUrl, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${anonKey}`,
      },
      body: JSON.stringify(signedRequest),
    });

    console.log(`[Zylo SDK] Response status: ${response.status}`);
    const data = await response.json() as { error?: { code?: string; message?: string; details?: Record<string, unknown> } };
    console.log(`[Zylo SDK] Response data:`, JSON.stringify(data, null, 2));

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

    // Edge Function returns { success: true, data: <actual response> }
    // Unwrap the nested data to avoid double-wrapping
    const responseData = (data as { data?: TResponse }).data;

    return {
      success: true,
      data: responseData,
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Network error';
    console.error(`[Zylo SDK] Edge Function error:`, error);
    return {
      success: false,
      error: {
        code: 'NETWORK_ERROR',
        message,
      },
    };
  }
}
