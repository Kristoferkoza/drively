import type { MetadataRoute } from 'next';

import { BRAND_NAME } from '@/lib/brand';

// A route instead of a static manifest.json: the installed app's name has to
// read from the one brand constant like every other user-facing name does.
export default function manifest(): MetadataRoute.Manifest {
    return {
        name: BRAND_NAME,
        short_name: BRAND_NAME,
        icons: [
            {
                src: '/web-app-manifest-192x192.png',
                sizes: '192x192',
                type: 'image/png',
                purpose: 'maskable',
            },
            {
                src: '/web-app-manifest-512x512.png',
                sizes: '512x512',
                type: 'image/png',
                purpose: 'maskable',
            },
        ],
        theme_color: '#ffffff',
        background_color: '#ffffff',
        display: 'standalone',
    };
}
