/**
 * Auth Internal Module
 *
 * Internal utilities for auth operations.
 */

export { signPayload, createSignedRequest, getProjectSecret } from './hmacSigner.js';
export { callEdgeFunction, type EdgeFunctionResponse } from './edgeClient.js';
