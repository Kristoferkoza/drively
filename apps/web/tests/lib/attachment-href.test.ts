import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    attachmentApiPath,
    attachmentHref,
    isAllowedAttachmentPath,
} from '@/lib/documents/attachment-href';

const SCHOOL =
    '/api/v1/schools/memberships/warszawa-autowera/documents/2efd8dfb-cea4-4a31-b7ce-d5083f7b7fc7/attachments/ae2d170a-e916-4c95-9f8f-ab1eee69071a/';
const STUDENT =
    '/api/v1/schools/my-courses/25805a85-3254-48d0-8138-848adbb343ef/documents/2efd8dfb-cea4-4a31-b7ce-d5083f7b7fc7/attachments/ae2d170a-e916-4c95-9f8f-ab1eee69071a/';

describe('attachmentHref', () => {
    it('points a browser at our own handler, without a trailing slash', () => {
        // The API endpoint wants a bearer token and the browser has none: the
        // web keeps it in an httpOnly cookie, so the request has to pass through
        // a route handler that can read it.
        assert.equal(
            attachmentHref(SCHOOL),
            '/api/dokumenty/memberships/warszawa-autowera/documents/2efd8dfb-cea4-4a31-b7ce-d5083f7b7fc7/attachments/ae2d170a-e916-4c95-9f8f-ab1eee69071a',
        );
        assert.equal(
            attachmentHref(STUDENT),
            '/api/dokumenty/my-courses/25805a85-3254-48d0-8138-848adbb343ef/documents/2efd8dfb-cea4-4a31-b7ce-d5083f7b7fc7/attachments/ae2d170a-e916-4c95-9f8f-ab1eee69071a',
        );
    });

    it('returns null instead of a link for anything unrecognised', () => {
        // The screen then shows the filename with no link. A name without a link
        // beats a link to somewhere nobody intended.
        assert.equal(attachmentHref(''), null);
        assert.equal(attachmentHref('/media/course-documents/x/y.png'), null);
        assert.equal(attachmentHref('https://evil.example/plik.png'), null);
    });
});

describe('the allowlist is the thing that stops a forged request', () => {
    it('accepts exactly the two addresses the API can answer', () => {
        assert.equal(isAllowedAttachmentPath(SCHOOL), true);
        assert.equal(isAllowedAttachmentPath(STUDENT), true);
    });

    it('refuses anything else that starts with the same prefix', () => {
        // This value reaches a server-side fetch, so a loose pattern would be a
        // request forgery rather than a cosmetic bug.
        for (const path of [
            '/api/v1/schools/memberships/warszawa-autowera/students/',
            '/api/v1/schools/memberships/warszawa-autowera/documents/bulk-export/',
            '/api/v1/auth/me/',
            '/api/v1/schools/memberships/../../auth/me/',
            SCHOOL.replace(/\/$/, ''),
        ]) {
            assert.equal(
                isAllowedAttachmentPath(path),
                false,
                `${path} must not be forwarded`,
            );
        }
    });
});

describe('attachmentApiPath', () => {
    it('rebuilds only an address the API can answer', () => {
        const segments = [
            'memberships',
            'warszawa-autowera',
            'documents',
            '2efd8dfb-cea4-4a31-b7ce-d5083f7b7fc7',
            'attachments',
            'ae2d170a-e916-4c95-9f8f-ab1eee69071a',
        ];
        assert.equal(attachmentApiPath(segments), SCHOOL);
    });

    it('refuses segments that would reach anywhere else', () => {
        assert.equal(attachmentApiPath(['memberships', 'x', 'students']), null);
        assert.equal(attachmentApiPath(['..', '..', 'auth', 'me']), null);
        assert.equal(attachmentApiPath([]), null);
    });
});
