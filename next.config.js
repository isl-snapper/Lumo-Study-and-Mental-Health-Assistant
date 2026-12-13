/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  eslint: { ignoreDuringBuilds: true },
  experimental: {
    // make sure the course outline .txt files are bundled into the serverless functions
    outputFileTracingIncludes: { '/api/**/*': ['./data/**/*'] },
  },
};

module.exports = nextConfig;
