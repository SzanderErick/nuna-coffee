import { randomBytes, randomUUID } from 'node:crypto';

export function generateUuid(): string {
  return randomUUID();
}

/** 24 random bytes base64url = 32 chars (192 bits). */
export function generateTrackingToken(): string {
  return randomBytes(24).toString('base64url');
}

export const TRACKING_TOKEN_REGEX = /^[A-Za-z0-9_-]{32}$/;
