/** @type {import('next').NextConfig} */
const nextConfig = {
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://vital-buzzard-27.clerk.accounts.dev https://challenges.cloudflare.com",
              "connect-src 'self' https://vital-buzzard-27.clerk.accounts.dev https://*.convex.cloud wss://*.convex.cloud",
              "img-src 'self' https://img.clerk.com",
              "worker-src 'self' blob:",
              "style-src 'self' 'unsafe-inline'",
              "frame-src 'self' https://challenges.cloudflare.com",
              "form-action 'self'",
            ].join('; '),
          },
        ],
      },
    ];
  },
};

module.exports = nextConfig;
