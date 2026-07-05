import type { NextConfig } from 'next';

import createNextIntlPlugin from 'next-intl/plugin';

const withNextIntl = createNextIntlPlugin('./src/i18n/request.ts');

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

const nextConfig: NextConfig = {
    output: 'standalone',
    poweredByHeader: false,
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

export default withNextIntl(nextConfig);
