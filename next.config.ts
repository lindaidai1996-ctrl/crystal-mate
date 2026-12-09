import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

export default withNextIntl({
  ...(process.env.DOCKER_STANDALONE === '1' ? { output: 'standalone' as const } : {}),
  headers() {
    return [
      {
        source: '/wedding/:image(.*\\.webp)',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      {
        source: '/wedding/admin',
        headers: [{ key: 'X-Robots-Tag', value: 'noindex, nofollow' }],
      },
    ];
  },
  reactStrictMode: true,
  devIndicators: false,
  distDir: process.env.E2E_DIST_DIR ?? '.next',
  serverExternalPackages: ['@prisma/client', 'cos-nodejs-sdk-v5', '@resvg/resvg-js'],
  outputFileTracingIncludes: {
    '/api/product-cards/**': ['./assets/product-card-fonts/**/*'],
  },
});
