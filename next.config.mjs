/** @type {import('next').NextConfig} */
const nextConfig = {
  serverExternalPackages: ['web-push', 'qrcode', 'nodemailer'],
  poweredByHeader: false,
};
export default nextConfig;
