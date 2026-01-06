/**
 * Rate Limiter Middleware
 *
 * Simple in-memory rate limiting for Express routes.
 * No external dependencies - suitable for single-instance deployments.
 *
 * ## Features
 *
 * - In-memory storage (no Redis required)
 * - Configurable window and max requests
 * - Auto-cleanup of expired entries
 * - IP-based or custom key extraction
 * - Sensible defaults for common use cases
 *
 * ## Usage
 *
 * ```typescript
 * import { rateLimit, authRateLimit, apiRateLimit } from '@zylo/sdk';
 *
 * // Use preset for auth endpoints (stricter)
 * router.post('/auth/login', authRateLimit, loginHandler);
 *
 * // Use preset for general API (more lenient)
 * router.get('/api/products', apiRateLimit, productsHandler);
 *
 * // Custom configuration
 * const customLimit = rateLimit({
 *   windowMs: 60 * 1000,  // 1 minute
 *   max: 10,              // 10 requests per window
 * });
 * router.post('/api/expensive', customLimit, expensiveHandler);
 * ```
 *
 * ## Presets
 *
 * | Preset | Window | Max | Use Case |
 * |--------|--------|-----|----------|
 * | authRateLimit | 15 min | 10 | Login, signup, password reset |
 * | apiRateLimit | 1 min | 100 | General API endpoints |
 * | strictRateLimit | 1 min | 5 | Sensitive operations |
 *
 * ## Response on Limit Exceeded
 *
 * ```json
 * {
 *   "success": false,
 *   "error": {
 *     "code": "RATE_LIMITED",
 *     "message": "Too many requests. Please try again later.",
 *     "retryAfter": 45
 *   }
 * }
 * ```
 *
 * ## Headers
 *
 * The middleware sets these headers on every response:
 * - `X-RateLimit-Limit`: Maximum requests allowed
 * - `X-RateLimit-Remaining`: Requests remaining in window
 * - `X-RateLimit-Reset`: Unix timestamp when window resets
 *
 * ## Notes
 *
 * - For multi-instance deployments, consider Redis-based rate limiting
 * - Memory cleanup runs automatically every 5 minutes
 * - Default key is IP address (supports X-Forwarded-For)
 */

import { Request, Response, NextFunction } from 'express';

// =============================================================================
// Types
// =============================================================================

export interface RateLimitOptions {
  /** Time window in milliseconds (default: 60000 = 1 minute) */
  windowMs?: number;
  /** Maximum requests per window (default: 100) */
  max?: number;
  /** Custom message when rate limited */
  message?: string;
  /** Skip rate limiting for certain requests */
  skip?: (req: Request) => boolean;
  /** Custom key generator (default: IP address) */
  keyGenerator?: (req: Request) => string;
  /** Include rate limit headers in response (default: true) */
  headers?: boolean;
}

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

// =============================================================================
// In-Memory Store
// =============================================================================

const store = new Map<string, RateLimitEntry>();

// Cleanup expired entries every 5 minutes
const CLEANUP_INTERVAL = 5 * 60 * 1000;

let cleanupTimer: NodeJS.Timeout | null = null;

function startCleanup(): void {
  if (cleanupTimer) return;

  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store.entries()) {
      if (entry.resetTime < now) {
        store.delete(key);
      }
    }
  }, CLEANUP_INTERVAL);

  // Don't prevent process from exiting
  cleanupTimer.unref();
}

// =============================================================================
// Key Extraction
// =============================================================================

/**
 * Extract client IP address from request.
 * Handles X-Forwarded-For for proxied requests.
 */
function getClientIp(req: Request): string {
  const forwarded = req.headers['x-forwarded-for'];
  if (forwarded) {
    const ips = Array.isArray(forwarded) ? forwarded[0] : forwarded.split(',')[0];
    return ips.trim();
  }
  return req.ip || req.socket.remoteAddress || 'unknown';
}

// =============================================================================
// Rate Limit Middleware Factory
// =============================================================================

/**
 * Create a rate limit middleware with custom options.
 *
 * @example
 * ```typescript
 * const limit = rateLimit({
 *   windowMs: 15 * 60 * 1000, // 15 minutes
 *   max: 5, // 5 requests per window
 *   message: 'Too many login attempts',
 * });
 *
 * router.post('/login', limit, loginHandler);
 * ```
 */
export function rateLimit(options: RateLimitOptions = {}) {
  const {
    windowMs = 60 * 1000, // 1 minute default
    max = 100,
    message = 'Too many requests. Please try again later.',
    skip,
    keyGenerator = getClientIp,
    headers = true,
  } = options;

  // Start cleanup on first use
  startCleanup();

  return (req: Request, res: Response, next: NextFunction): void => {
    // Skip if configured
    if (skip && skip(req)) {
      next();
      return;
    }

    const key = keyGenerator(req);
    const now = Date.now();

    // Get or create entry
    let entry = store.get(key);

    if (!entry || entry.resetTime < now) {
      // New window
      entry = {
        count: 1,
        resetTime: now + windowMs,
      };
      store.set(key, entry);
    } else {
      // Increment existing
      entry.count++;
    }

    const remaining = Math.max(0, max - entry.count);
    const resetSeconds = Math.ceil((entry.resetTime - now) / 1000);

    // Set headers
    if (headers) {
      res.setHeader('X-RateLimit-Limit', max);
      res.setHeader('X-RateLimit-Remaining', remaining);
      res.setHeader('X-RateLimit-Reset', Math.ceil(entry.resetTime / 1000));
    }

    // Check if over limit
    if (entry.count > max) {
      res.setHeader('Retry-After', resetSeconds);
      res.status(429).json({
        success: false,
        error: {
          code: 'RATE_LIMITED',
          message,
          retryAfter: resetSeconds,
        },
      });
      return;
    }

    next();
  };
}

// =============================================================================
// Presets
// =============================================================================

/**
 * Rate limit preset for auth endpoints.
 * 10 requests per 15 minutes - prevents brute force attacks.
 *
 * @example
 * ```typescript
 * router.post('/auth/login', authRateLimit, loginHandler);
 * router.post('/auth/signup', authRateLimit, signupHandler);
 * router.post('/auth/reset-password', authRateLimit, resetHandler);
 * ```
 */
export const authRateLimit = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 10,
  message: 'Too many authentication attempts. Please try again in 15 minutes.',
});

/**
 * Rate limit preset for general API endpoints.
 * 100 requests per minute - reasonable for most APIs.
 *
 * @example
 * ```typescript
 * router.use('/api', apiRateLimit);
 * ```
 */
export const apiRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100,
  message: 'Too many requests. Please slow down.',
});

/**
 * Rate limit preset for sensitive operations.
 * 5 requests per minute - for expensive or sensitive endpoints.
 *
 * @example
 * ```typescript
 * router.post('/api/send-email', strictRateLimit, sendEmailHandler);
 * router.post('/api/export-data', strictRateLimit, exportHandler);
 * ```
 */
export const strictRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5,
  message: 'Rate limit exceeded for this operation. Please wait a moment.',
});

/**
 * Create a rate limit scoped by user ID instead of IP.
 * Useful when users might share IPs (corporate networks, VPNs).
 *
 * @example
 * ```typescript
 * // Use after requireAuth so req.auth is available
 * const userRateLimit = createUserRateLimit({ max: 50 });
 * router.get('/api/data', requireAuth, userRateLimit, dataHandler);
 * ```
 */
export function createUserRateLimit(options: Omit<RateLimitOptions, 'keyGenerator'> = {}) {
  return rateLimit({
    ...options,
    keyGenerator: (req: Request) => {
      // Use user ID if authenticated, fall back to IP
      const userId = (req as Request & { auth?: { user?: { id?: string } } }).auth?.user?.id;
      return userId || getClientIp(req);
    },
  });
}
