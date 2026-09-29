import { readdirSync } from 'node:fs';
import { join } from 'node:path';

import * as registry from './routes';

const appDir = join(__dirname, '..', '..', 'app');

// Expo Router's own mapping: groups vanish from the URL, `index` is its folder,
// and a `[param]` file answers any value in that segment.
const screenAddresses = new Set(
    readdirSync(appDir, { recursive: true, encoding: 'utf8' })
        .filter(
            (file) =>
                /\.tsx$/.test(file) && !/(^|[\\/])_layout\.tsx$/.test(file),
        )
        .map((file) => {
            const segments = file
                .replace(/\.tsx$/, '')
                .split(/[\\/]/)
                .filter(
                    (segment) =>
                        !/^\(.+\)$/.test(segment) && segment !== 'index',
                )
                .map((segment) => segment.replace(/^\[(.+)\]$/, '{$1}'));
            return `/${segments.join('/')}`;
        }),
);

const templates = Object.values(registry).flatMap((group) =>
    (Object.values(group) as { template: string }[]).map(
        (route) => route.template,
    ),
);

describe('route registry', () => {
    it.each(templates)('%s resolves to a screen file', (template) => {
        expect(screenAddresses).toContain(template);
    });

    it('formats params into the template, encoded', () => {
        expect(registry.courseRoutes.lessons.format({ uuid: 'a b' })).toBe(
            '/kurs/a%20b/jazdy',
        );
        expect(registry.tabRoutes.home.format()).toBe('/');
    });

    it('throws on an empty param rather than producing a broken address', () => {
        expect(() =>
            registry.courseRoutes.detail.format({ uuid: '' }),
        ).toThrow();
    });
});
