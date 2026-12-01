import { randomBytes } from 'node:crypto';

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // 32 chars, 0/O/1/I nahi

export const generateOrderNumber = (date: Date = new Date()): string => {
  const datePart = date.toISOString().slice(0, 10).replace(/-/g, '');

  let suffix = '';
  for (const byte of randomBytes(8)) {
    suffix += ALPHABET[byte % ALPHABET.length];
  }

  return `ORD-${datePart}-${suffix}`;
};
