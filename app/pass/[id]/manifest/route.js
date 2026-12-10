// Same as public/manifest.webmanifest, but the installed app opens this guest's pass.
export async function GET(_req, { params }) {
  const { id } = await params;
  const url = `/pass/${encodeURIComponent(id.toUpperCase())}`;
  return Response.json(
    {
      id: url,
      name: 'Party With The Squad',
      short_name: 'PWTS',
      start_url: url,
      scope: '/',
      display: 'standalone',
      background_color: '#0E1116',
      theme_color: '#0E1116',
      icons: [
        { src: '/brand/icon-192.png', sizes: '192x192', type: 'image/png' },
        { src: '/brand/icon-512.png', sizes: '512x512', type: 'image/png' },
      ],
    },
    { headers: { 'content-type': 'application/manifest+json' } }
  );
}
