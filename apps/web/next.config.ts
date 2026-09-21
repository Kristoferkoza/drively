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

/**
 * The addresses this machine answers on, so a phone can open the dev server.
 *
 * Next refuses cross-origin requests to `/_next/*` in development, and a device
 * on the same Wi-Fi reaches the app by LAN address, which is not `localhost`.
 * The refusal is a 403 on every dev asset, so the HTML arrives and the client
 * bundle does not: the page renders perfectly and then does nothing. A login
 * button submits nothing, a theme toggle toggles nothing, and there is no error
 * on screen to explain it, because the code that would report one never loaded.
 *
 * Derived rather than written down: the address comes from DHCP and changes
 * with the network. Nothing here widens production, where the option has no
 * effect, and it allows only the interfaces this machine already listens on.
 */
const getLocalNetworkOrigins = (): string[] =>
    Object.values(networkInterfaces())
        .flat()
        .filter((details) => details?.family === 'IPv4' && !details.internal)
        .map((details) => details!.address);

const nextConfig: NextConfig = {
    allowedDevOrigins: getLocalNetworkOrigins(),
    output: 'standalone',
    // The workspace root, not this directory (L26-RUN-01). In a pnpm monorepo
    // Next guesses the tracing root from the nearest lockfile and warns when it
    // has to; left to guess inside the image it traces from apps/web and the
    // standalone bundle comes out missing the hoisted node_modules, which fails
    // at the first request rather than at build time.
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
        // `optimizeCss` (Critters/Beasties) only runs under the Webpack
        // compiler; this project's production build uses Turbopack (Next 16
        // default for `next build`, see package.json), where the flag is
        // silently a no-op. `inlineCss` is the Turbopack-compatible
        // replacement: it converts the render-blocking `<link
        // rel="stylesheet">` into an inline `<style>` on first load, which is
        // exactly what a Tailwind app needs to avoid a blank first paint
        // (QA-DESIGN-036). No extra dependency required.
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
