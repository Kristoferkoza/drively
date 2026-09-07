import type { ExpoConfig } from 'expo/config';

import { BRAND_NAME, BRAND_SLUG } from './src/lib/brand';

// A config module instead of app.json: the installed app's name, its slug, its
// URL scheme and the two permission prompts all carry the brand, and static
// JSON cannot read a constant. Everything else here is the same configuration
// app.json held.
const config: ExpoConfig = {
    name: BRAND_NAME,
    slug: BRAND_SLUG,
    version: '1.0.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    scheme: BRAND_SLUG,
    userInterfaceStyle: 'automatic',
    ios: {
        supportsTablet: true,
    },
    android: {
        adaptiveIcon: {
            backgroundColor: '#E6F4FE',
            foregroundImage: './assets/android-icon-foreground.png',
            backgroundImage: './assets/android-icon-background.png',
            monochromeImage: './assets/android-icon-monochrome.png',
        },
        predictiveBackGestureEnabled: false,
    },
    web: {
        favicon: './assets/favicon.png',
    },
    plugins: [
        'expo-router',
        'expo-secure-store',
        'expo-web-browser',
        '@react-native-community/datetimepicker',
        [
            'expo-image-picker',
            {
                photosPermission: `${BRAND_NAME} prosi o dostęp do zdjęć, żebyś mógł wysłać skan dokumentu kursu.`,
                cameraPermission: `${BRAND_NAME} prosi o dostęp do aparatu, żebyś mógł sfotografować dokument kursu.`,
            },
        ],
        'expo-video',
    ],
};

export default config;
