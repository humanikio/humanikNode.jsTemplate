/**
 * @zylo/sdk-shared
 *
 * Shared types, interfaces, and utilities used by both
 * @zylo/sdk (backend) and @zylo/sdk-react (frontend)
 */

// ============================================================
// Contracts (API boundaries)
// ============================================================

export * from './contracts/index.js';

// ============================================================
// Feature Configuration Types
// ============================================================

export type FeatureKey = 'auth';

export interface FeatureConfig {
  enabled: boolean;
  provider?: string;
  settings?: Record<string, unknown>;
}

export interface ZyloConfig {
  projectId: string;
  features: Partial<Record<FeatureKey, FeatureConfig>>;
  environment: 'development' | 'staging' | 'production';
}

// ============================================================
// API Response Types
// ============================================================

export interface ZyloApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
    details?: Record<string, unknown>;
  };
}

// ============================================================
// Error Types
// ============================================================

export class ZyloError extends Error {
  constructor(
    message: string,
    public code: string,
    public statusCode: number = 500,
    public details?: Record<string, unknown>
  ) {
    super(message);
    this.name = 'ZyloError';
  }
}

export class AuthError extends ZyloError {
  constructor(message: string, code: string = 'AUTH_ERROR', details?: Record<string, unknown>) {
    super(message, code, 401, details);
    this.name = 'AuthError';
  }
}

export class ValidationError extends ZyloError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'VALIDATION_ERROR', 400, details);
    this.name = 'ValidationError';
  }
}

export class NotFoundError extends ZyloError {
  constructor(message: string, details?: Record<string, unknown>) {
    super(message, 'NOT_FOUND', 404, details);
    this.name = 'NotFoundError';
  }
}

// ============================================================
// Utility Types
// ============================================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type AsyncResult<T, E = Error> = Promise<{ data: T; error: null } | { data: null; error: E }>;
