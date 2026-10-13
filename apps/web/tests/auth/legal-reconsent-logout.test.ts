import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const reconsentCard = readFileSync(
    'src/app/(auth)/zgody/components/LegalReconsentCard.tsx',
    'utf8',
);
const profileLogoutCard = readFileSync(
    'src/app/(dashboard)/profil/akcje/components/LogoutCard.tsx',
    'utf8',
);
const accountMenu = readFileSync(
    'src/app/(dashboard)/components/AccountMenu.tsx',
    'utf8',
);
const moreSheet = readFileSync(
    'src/app/(dashboard)/components/BottomNavOverflowSheet.tsx',
    'utf8',
);
const logoutButton = readFileSync(
    'src/app/(auth)/wyloguj/components/LogoutButton.tsx',
    'utf8',
);

describe('signing out of the consent screen', () => {
    it('offers "Wyloguj się" to a person who will not accept the new documents', () => {
        assert.match(reconsentCard, /<LogoutButton\b/);
    });

    it('uses the same sign-out as the profile, not a second copy', () => {
        assert.match(profileLogoutCard, /<LogoutButton\b/);
        assert.doesNotMatch(profileLogoutCard, /\blogout\(/);
        assert.doesNotMatch(reconsentCard, /\blogout\(/);
        assert.match(logoutButton, /await logout\(\);/);
        assert.match(
            logoutButton,
            /router\.replace\(authRoutes\.login\.format\(\)\)/,
        );
    });
});

describe('signing out of the panel', () => {
    it('the account menu and the More sheet use the same sign-out', () => {
        for (const surface of [accountMenu, moreSheet]) {
            assert.match(surface, /<LogoutButton\b/);
            assert.doesNotMatch(surface, /\blogout\(/);
        }
    });
});
