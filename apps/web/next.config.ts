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

// Uploaded media is stored by the backend and addressed as `/media/...`. Left
// alone, the browser resolves that against the web origin, which serves
// nothing there, so every school cover and avatar 404s unless
// `NEXT_PUBLIC_API_URL` happens to be set. Proxying the path server-side makes
// media same-origin: it works without that variable, and `next/image` treats
// it as a local file instead of a remote host it has to allow-list (Next 16
// refuses to optimize images fetched from private IPs, which is exactly what a
// local backend is).
const getMediaRewrites = async () => {
    const target = (process.env.INTERNAL_API_URL || '').replace(/\/$/, '');
    if (!target) return [];

    return [{ source: '/media/:path*', destination: `${target}/media/:path*` }];
};

const nextConfig: NextConfig = {
    output: 'standalone',
    // The workspace root, not this directory (L26-RUN-01). In a pnpm monorepo
    // Next guesses the tracing root from the nearest lockfile and warns when it
    // has to; left to guess inside the image it traces from apps/web and the
    // standalone bundle comes out missing the hoisted node_modules, which fails
    // at the first request rather than at build time.
    outputFileTracingRoot: path.join(__dirname, '..', '..'),
    poweredByHeader: false,
    rewrites: getMediaRewrites,
    experimental: {
        serverActions: {
            bodySizeLimit: '5mb',
        },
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
