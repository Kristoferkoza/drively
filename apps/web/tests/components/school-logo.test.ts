import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { describe, it } from 'node:test';

import { showsSchoolLogo } from '@/components/SchoolLogo';

// Literal path relative to the runner's cwd (`apps/web`).
const logoSource = readFileSync('src/components/SchoolLogo.tsx', 'utf8');
// The installed Radix avatar, a sibling of the `radix-ui` package that wraps it.
const avatarSource = readFileSync(
    join(
        dirname(require.resolve('radix-ui/package.json')),
        '..',
        '@radix-ui',
        'react-avatar',
        'dist',
        'index.js',
    ),
    'utf8',
);

describe('the school logo', () => {
    it('shows an uploaded logo and its initials only without one or after it failed', () => {
        assert.equal(showsSchoolLogo('/media/schools/logo.webp', null), true);
        assert.equal(showsSchoolLogo('', null), false);
        assert.equal(
            showsSchoolLogo(
                '/media/schools/logo.webp',
                '/media/schools/logo.webp',
            ),
            false,
        );
        assert.equal(
            showsSchoolLogo(
                '/media/schools/new.webp',
                '/media/schools/old.webp',
            ),
            true,
        );
    });

    // Radix's AvatarImage tracks the `src` it is given; without one it reports
    // an error at once, so wrapping next/image with `asChild` hid every logo.
    it('does not hand the logo to an AvatarImage that never sees its src', () => {
        assert.match(
            avatarSource,
            /if \(!src\) \{\s*setLoadingStatus\(ImageLoadingStatus\.Error\)/,
        );
        assert.doesNotMatch(logoSource, /<AvatarImage/);
    });
});
