import { API_URL } from '@/lib/env';

import { practiceMediaSchema } from './api';

/**
 * A question's picture has to survive the trip from the backend to an `Image`.
 *
 * The backend answers a root-relative path because the web app proxies that
 * path to it. React Native has no origin to resolve against, so the same string
 * is not a location and the question renders without the material it is asking
 * about.
 */
describe('practice media url', () => {
    it('resolves a root-relative path against the API host', () => {
        const media = practiceMediaSchema.parse({
            type: 'image',
            url: '/media/theory/questions/sign.jpg',
            title: 'sign.jpg',
            alt: 'Materiał do pytania 1',
        });

        expect(media.url).toBe(`${API_URL}/media/theory/questions/sign.jpg`);
    });

    it('leaves an absolute url alone', () => {
        const media = practiceMediaSchema.parse({
            type: 'video',
            url: 'https://cdn.example.com/theory/clip.mp4',
        });

        expect(media.url).toBe('https://cdn.example.com/theory/clip.mp4');
    });

    it.each([null, undefined, ''])('answers null for %p', (url) => {
        expect(
            practiceMediaSchema.parse({ type: 'image', url }).url,
        ).toBeNull();
    });

    it('never leaves a path the device cannot open', () => {
        const media = practiceMediaSchema.parse({
            type: 'image',
            url: '/media/theory/questions/sign.jpg',
        });

        expect(media.url?.startsWith('http')).toBe(true);
    });
});
