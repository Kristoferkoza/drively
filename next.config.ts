import type { NextConfig } from 'next';

type RemotePattern = NonNullable<
    NonNullable<NextConfig['images']>['remotePatterns']
>[number];

const getTheoryMediaRemotePatterns = (): RemotePattern[] => {
    const value = process.env.NEXT_PUBLIC_THEORY_MEDIA_IMAGE_REMOTE_PATTERNS;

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
        ],
    },
};

export default nextConfig;
