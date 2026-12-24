import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  output: 'standalone',
  poweredByHeader: false,
  turbopack: { root: import.meta.dirname },
  outputFileTracingRoot: import.meta.dirname,
  // Never ship a local database or secrets inside the standalone bundle.
  outputFileTracingExcludes: { '*': ['./data/**', './.env', './.env.*', './tests/**'] },
  outputFileTracingIncludes: { '*': ['./node_modules/better-sqlite3/prebuilds/**'] },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'X-Frame-Options', value: 'DENY' },
          { key: 'Referrer-Policy', value: 'same-origin' },
        ],
      },
    ]
  },
}

export default nextConfig
