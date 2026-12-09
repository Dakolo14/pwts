/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['web-push', 'qrcode', 'nodemailer', '@libsql/client'],
  poweredByHeader: false,
};
export default nextConfig;
