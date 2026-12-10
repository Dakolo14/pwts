import 'server-only';
import { headers } from 'next/headers';

export const json = (data, status = 200) => Response.json(data, { status });
export const fail = (error, status = 400) => Response.json({ error }, { status });

export async function readBody(req) {
  try {
    const text = await req.text();
    if (text.length > 20000) return null;
    return JSON.parse(text || '{}');
  } catch {
    return null;
  }
}

// Simple in-memory rate limit (per IP + bucket). Good enough for one server.
// Keep guest-facing limits generous: Nigerian mobile networks put many phones behind one IP.
const buckets = globalThis.__squadRate ?? (globalThis.__squadRate = new Map());
export async function rateLimited(bucket, max, windowMs = 10 * 60 * 1000) {
  const h = await headers();
  const ip = (h.get('x-forwarded-for') || '').split(',')[0].trim() || h.get('x-real-ip') || 'local';
  const key = `${bucket}:${ip}`;
  const now = Date.now();
  const entry = buckets.get(key);
  if (!entry || entry.reset < now) {
    buckets.set(key, { count: 1, reset: now + windowMs });
    return false;
  }
  entry.count += 1;
  return entry.count > max;
}

export function normalizeCode(raw) {
  let c = String(raw || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (c.startsWith('SQD')) c = c.slice(3);
  return c.length === 5 ? `SQD-${c}` : null;
}

// Nigerian-friendly phone normalisation → +234XXXXXXXXXX
export function normalizePhone(raw) {
  let d = String(raw || '').replace(/[^\d+]/g, '');
  if (d.startsWith('+')) d = d.slice(1);
  if (d.startsWith('0') && d.length === 11) d = `234${d.slice(1)}`;
  if (d.length === 10 && /^[789]/.test(d)) d = `234${d}`;
  if (!/^\d{10,15}$/.test(d)) return null;
  return `+${d}`;
}

export const clean = (s, max = 120) => String(s ?? '').trim().replace(/\s+/g, ' ').slice(0, max);
