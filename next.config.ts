import type { NextConfig } from 'next';

// 캐시된 Notion 이미지는 R2 공개 주소로 302/렌더되므로 이미지 옵티마이저가 그 호스트를 허용해야 한다.
const r2PublicUrl = process.env.R2_PUBLIC_URL ? new URL(process.env.R2_PUBLIC_URL) : null;

const nextConfig: NextConfig = {
  /* config options here */
  poweredByHeader: false,
  images: {
    localPatterns: [
      {
        pathname: '/**',
      },
    ],
    remotePatterns: [
      {
        hostname: 'picsum.photos',
      },
      {
        hostname: 'images.unsplash.com',
      },
      {
        hostname: 'prod-files-secure.s3.us-west-2.amazonaws.com',
      },
      {
        hostname: 'www.w3.org',
      },
      {
        hostname: 'www.notion.so',
      },
      {
        hostname: 'localhost',
        port: '3000',
      },
      {
        hostname: 'notion-blog-nextjs-brown.vercel.app',
      },
      ...(r2PublicUrl
        ? [
            {
              protocol: r2PublicUrl.protocol === 'http:' ? ('http' as const) : ('https' as const),
              hostname: r2PublicUrl.hostname,
            },
          ]
        : []),
    ],
    dangerouslyAllowSVG: true,
    contentDispositionType: 'attachment',
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  pageExtensions: ['ts', 'tsx', 'mdx', 'js', 'jsx', 'md'],
  reactStrictMode: true,
  experimental: {
    optimizeCss: false,
  },
  turbopack: {},
  headers: async () => {
    return [
      {
        source: '/_next/image/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=86400',
          },
        ],
      },
    ];
  },
};

export default nextConfig;
