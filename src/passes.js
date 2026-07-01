import { randomUUID } from 'node:crypto';

/**
 * Supported pass categories. Each maps to a display label and an accent
 * colour used by the wallet-style UI.
 */
export const PASS_TYPES = {
  event: { label: 'Event Ticket', color: '#7c3aed' },
  boarding: { label: 'Boarding Pass', color: '#2563eb' },
  membership: { label: 'Membership', color: '#059669' },
  loyalty: { label: 'Loyalty Card', color: '#d97706' },
  coupon: { label: 'Coupon', color: '#db2777' },
};

const isBlank = (value) =>
  value === undefined || value === null || String(value).trim() === '';

/**
 * Validate and normalise raw input into a stored pass.
 * Throws an Error with a human-readable message on invalid input.
 */
export function buildPass(input, { now } = {}) {
  const errors = [];

  const type = String(input.type ?? '').trim();
  if (!PASS_TYPES[type]) {
    errors.push(
      `type must be one of: ${Object.keys(PASS_TYPES).join(', ')}`
    );
  }

  if (isBlank(input.title)) errors.push('title is required');
  if (isBlank(input.holderName)) errors.push('holderName is required');

  let expiresAt = null;
  if (!isBlank(input.expiresAt)) {
    const parsed = new Date(input.expiresAt);
    if (Number.isNaN(parsed.getTime())) {
      errors.push('expiresAt must be a valid date');
    } else {
      expiresAt = parsed.toISOString();
    }
  }

  if (errors.length > 0) {
    const err = new Error(errors.join('; '));
    err.statusCode = 400;
    throw err;
  }

  const createdAt = (now ?? new Date()).toISOString();

  return {
    id: randomUUID(),
    type,
    title: String(input.title).trim(),
    holderName: String(input.holderName).trim(),
    description: isBlank(input.description)
      ? ''
      : String(input.description).trim(),
    // Free-form key/value fields shown on the pass (e.g. Seat, Gate, Tier).
    fields: normaliseFields(input.fields),
    expiresAt,
    createdAt,
  };
}

function normaliseFields(fields) {
  if (!fields || typeof fields !== 'object') return {};
  const out = {};
  for (const [key, value] of Object.entries(fields)) {
    if (isBlank(key) || isBlank(value)) continue;
    out[String(key).trim()] = String(value).trim();
  }
  return out;
}

/**
 * Deterministic payload encoded into the pass QR code. Scanners can parse
 * this to verify the pass identity and expiry.
 */
export function qrPayload(pass) {
  return JSON.stringify({
    v: 1,
    id: pass.id,
    type: pass.type,
    holder: pass.holderName,
    exp: pass.expiresAt,
  });
}

export function isExpired(pass, now = new Date()) {
  if (!pass.expiresAt) return false;
  return new Date(pass.expiresAt).getTime() < now.getTime();
}
