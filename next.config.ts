import type { NextConfig } from 'next';

const rawBase = process.env.BASE_PATH?.trim().replace(/^\/+|\/+$/g, '');
const basePath = rawBase ? `/${rawBase}` : undefined;

const nextConfig: NextConfig = {
  output: 'export',
  trailingSlash: true,
  basePath,
  images: {
    unoptimized: true,
  },
  env: {
    NEXT_PUBLIC_BASE_PATH: basePath ?? '',
  },
};

export default nextConfig;
