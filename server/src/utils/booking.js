import crypto from 'crypto';

export function createBookingReference() {
  return `DSE-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
}
