import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getSocialLoginUrl } from '@/app/(auth)/logowanie/components/social-login-url';

describe('getSocialLoginUrl', () => {
    it('builds an absolute backend OAuth URL', () => {
        assert.equal(
            getSocialLoginUrl(
                '/api/v1/auth/oauth/google/login/',
                'http://localhost:8000',
            ),
            'http://localhost:8000/api/v1/auth/oauth/google/login/',
        );
    });

    it('returns null when the public API URL is empty', () => {
        assert.equal(
            getSocialLoginUrl('/api/v1/auth/oauth/google/login/', ''),
            null,
        );
    });

    it('returns null when the public API URL is not absolute', () => {
        assert.equal(
            getSocialLoginUrl('/api/v1/auth/oauth/google/login/', 'api'),
            null,
        );
    });
});
