/** @type {import('next').NextConfig} */
const nextConfig = {
  distDir: process.env.NEXT_DIST_DIR ?? '.next',
  devIndicators: false,
  webpack(config) {
    if (process.env.NEXT_DISABLE_BUILD_CACHE === '1') config.cache = false;
    return config;
  },
  async rewrites() {
    const apiUrl = process.env.API_URL ?? 'http://localhost:4210';
    return [{ source: '/api/:path*', destination: `${apiUrl}/api/:path*` }];
  },
};

export default nextConfig;
