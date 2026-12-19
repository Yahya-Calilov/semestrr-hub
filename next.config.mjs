/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: {
    // Layihə ilk quraşdırmada build-i bloklamamaq üçün (CI-da `npm run lint` işlədin).
    ignoreDuringBuilds: true,
  },
  experimental: {
    serverActions: {
      // Fayl yükləmələri üçün server action gövdə limiti (25 MB).
      bodySizeLimit: "25mb",
    },
  },
};

export default nextConfig;
