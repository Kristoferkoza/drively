import { networkInterfaces } from 'node:os';
import path from 'node:path';
import type { NextConfig } from 'next';

type RemotePattern = NonNullable<
    NonNullable<NextConfig['images']>['remotePatterns']
>[number];

const getRemotePatternsFromCsv = (value?: string): RemotePattern[] => {
    if (!value) return [];

    return value
        .split(',')
        .map((source) => source.trim())
        .filter(Boolean)
        .map((source) => {
            if (source.startsWith('http://') || source.startsWith('https://')) {
                const url = new URL(source);

                return {
                    protocol: url.protocol.replace(':', '') as 'http' | 'https',
                    hostname: url.hostname,
                    ...(url.port ? { port: url.port } : {}),
                    pathname: '/**',
                };
            }

            return {
                protocol: 'https',
                hostname: source,
                pathname: '/**',
            };
        });
};

const getTheoryMediaRemotePatterns = (): RemotePattern[] =>
    getRemotePatternsFromCsv(
        process.env.NEXT_PUBLIC_THEORY_MEDIA_IMAGE_REMOTE_PATTERNS,
    );

const getApiMediaRemotePatterns = (): RemotePattern[] =>
    getRemotePatternsFromCsv(
        process.env.NEXT_PUBLIC_API_URL ||
            process.env.NEXT_PUBLIC_PUBLIC_API_URL ||
            process.env.PUBLIC_API_URL,
    );

// Proxied so uploaded `/media/...` is same-origin: it works without `NEXT_PUBLIC_API_URL`,
// and `next/image` treats it as local (Next 16 refuses to optimize images from private IPs).
const getMediaRewrites = () => {
    const target = (process.env.INTERNAL_API_URL || '').replace(/\/$/, '');

    return Promise.resolve(
        target
            ? [
                  {
                      source: '/media/:path*',
                      destination: `${target}/media/:path*`,
                  },
              ]
            : [],
    );
};

/**
 * The LAN addresses of this machine, so a phone on the same Wi-Fi can open the dev server:
 * Next answers 403 on cross-origin `/_next/*` in development, and the page never hydrates.
 * Derived because DHCP changes the address; the option has no effect in production.
 */
const getLocalNetworkOrigins = (): string[] =>
    Object.values(networkInterfaces())
        .flat()
        .filter((details) => details?.family === 'IPv4' && !details.internal)
        .map((details) => details!.address);

const nextConfig: NextConfig = {
    allowedDevOrigins: getLocalNetworkOrigins(),
    output: 'standalone',
    // The workspace root: traced from apps/web, the standalone bundle misses the hoisted
    // node_modules and fails at the first request instead of at build time.
    outputFileTracingRoot: path.join(__dirname, '..', '..'),
    // playwright-core reads this file through a computed path the tracer cannot
    // follow; without it the document archive routes fail on their first launch.
    outputFileTracingIncludes: {
        '/szkoly/*/kursanci/{*/komplet,eksport/pobierz}': [
            '../../node_modules/.pnpm/playwright-core@*/node_modules/playwright-core/browsers.json',
        ],
    },
    poweredByHeader: false,
    rewrites: getMediaRewrites,
    experimental: {
        serverActions: {
            // A 10 MB scan, which the form promises and the backend accepts,
            // plus the multipart overhead the action adds around it.
            bodySizeLimit: '11mb',
        },
        // `optimizeCss` is a no-op under Turbopack, which builds production here; `inlineCss`
        // inlines the render-blocking stylesheet so the first paint is not blank.
        inlineCss: true,
    },
    images: {
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
            ...getTheoryMediaRemotePatterns(),
            ...getApiMediaRemotePatterns(),
        ],
    },
};

export default nextConfig;
