import QRCode from 'qrcode';
import { db } from '@/lib/db';

export async function GET(_req, { params }) {
  const { id } = await params;
  const passId = String(id).toUpperCase();
  if (!(await db.prepare('SELECT 1 FROM registrations WHERE pass_id = ? AND revoked_at IS NULL').get(passId))) {
    return new Response('Not found', { status: 404 });
  }
  const svg = await QRCode.toString(`SQUAD:${passId}`, {
    type: 'svg',
    margin: 0,
    errorCorrectionLevel: 'M',
    color: { dark: '#0E1116', light: '#00000000' },
  });
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml', 'Cache-Control': 'private, no-store' } });
}
