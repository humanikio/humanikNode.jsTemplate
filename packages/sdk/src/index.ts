/**
 * @zylo/sdk
 *
 * Backend SDK for Zylo projects. Provides authentication functionality
 * with Supabase Edge Function integration via HMAC-signed requests.
 *
 * ============================================================
 * SDK ARCHITECTURE
 * ============================================================
 *
 * ## Auth Module
 *
 * The auth module provides:
 * - **signUp** - Register new users
 * - **signIn** - Authenticate users
 * - **signOut** - End user sessions
 * - **verifySession** - Validate JWT tokens
 * - **refreshToken** - Get new access tokens
 *
 * ## Auth Middleware
 *
 * For protecting API routes:
 * - **requireAuth** - Blocks unauthenticated requests, sets req.user
 * - **optionalAuth** - Allows unauthenticated requests, sets req.user if present
 *
 * ## Integration with Frontend (sdk-react)
 *
 * The backend SDK works in tandem with @zylo/sdk-react:
 *
 * **Fixed Auth Endpoints** (handled by authService in frontend)
 * Backend exposes routes at: /auth/signup, /auth/signin, /auth/refresh, etc.
 * Frontend authService calls these endpoints directly.
 *
 * **Custom Protected Endpoints** (handled by authenticatedClient in frontend)
 * When you add new protected routes:
 *
 * ```typescript
 * // Backend: Create protected route
 * import { requireAuth } from '@zylo/sdk';
 *
 * router.get('/api/products', requireAuth, async (req, res) => {
 *   // req.user contains the authenticated user
 *   const products = await getProductsForUser(req.user.id);
 *   res.json({ success: true, data: products });
 * });
 * ```
 *
 * Frontend services use authenticatedClient which:
 * - Automatically injects JWT Bearer token
 * - Refreshes expired tokens
 * - Retries on 401 with fresh token
 *
 * ```typescript
 * // Frontend: Call protected route
 * import { authenticatedClient } from '@zylo/sdk-react';
 *
 * const { data } = await authenticatedClient.get('/api/products');
 * ```
 *
 * ============================================================
 */

import type { ZyloConfig, FeatureKey } from '@zylo/sdk-shared';

// Re-export all types from shared
export * from '@zylo/sdk-shared';

// Re-export auth module
export * from './auth/index.js';

// Re-export middleware utilities
export * from './middleware/index.js';

// ============================================================
// SDK Configuration
// ============================================================

let sdkConfig: ZyloConfig | null = null;

/**
 * Initialize the Zylo SDK with your project configuration.
 * This should be called once at application startup.
 *
 * @example
 * ```ts
 * import { initZylo } from '@zylo/sdk';
 * import config from './zylo.config.json';
 *
 * initZylo(config);
 * ```
 */
export function initZylo(config: ZyloConfig): void {
  sdkConfig = config;
  console.log(`[Zylo SDK] Initialized for project: ${config.projectId}`);
  console.log(`[Zylo SDK] Environment: ${config.environment}`);
  console.log(`[Zylo SDK] Enabled features:`, Object.keys(config.features).filter(
    (key) => config.features[key as FeatureKey]?.enabled
  ));
}

/**
 * Get the current SDK configuration.
 * Throws if SDK is not initialized.
 */
export function getConfig(): ZyloConfig {
  if (!sdkConfig) {
    throw new Error('[Zylo SDK] SDK not initialized. Call initZylo() first.');
  }
  return sdkConfig;
}

/**
 * Check if a feature is enabled in the current configuration.
 */
export function isFeatureEnabled(feature: FeatureKey): boolean {
  if (!sdkConfig) {
    return false;
  }
  return sdkConfig.features[feature]?.enabled ?? false;
}

/**
 * Assert that a feature is enabled. Throws if not.
 * Used internally by SDK modules to enforce protocol.
 */
export function assertFeatureEnabled(feature: FeatureKey): void {
  if (!isFeatureEnabled(feature)) {
    throw new Error(
      `[Zylo SDK] Feature '${feature}' is not enabled. ` +
      `Enable it in your Zylo dashboard and redeploy.`
    );
  }
}

/**
 * Get the provider for a specific feature.
 */
export function getFeatureProvider(feature: FeatureKey): string | undefined {
  return sdkConfig?.features[feature]?.provider;
}
