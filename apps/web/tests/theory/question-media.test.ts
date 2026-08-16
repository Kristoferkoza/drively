import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { theoryQuestionMediaSchema } from '@/app/(dashboard)/teoria/lib/media';

describe('theory question media', () => {
    it('drops the file name the backend keeps as a lookup key', () => {
        // `media_title` is written by the importer and used by the media sync to
        // find the file on disk. It reached a screen reader as the description
        // of the road situation being asked about.
        const media = theoryQuestionMediaSchema.parse({
            type: 'image',
            url: '/media/theory/questions/Slajd799_cen_1024x576.jpg',
            title: 'Slajd799_cen_1024x576.jpg',
            alt: 'Materiał do pytania 10089',
        });

        assert.ok(!('title' in media));
        assert.equal(media.alt, 'Materiał do pytania 10089');
        assert.equal(
            media.src,
            '/media/theory/questions/Slajd799_cen_1024x576.jpg',
        );
    });

    it('falls back to a sentence, never to the file name', () => {
        const media = theoryQuestionMediaSchema.parse({
            type: 'image',
            url: '/media/theory/questions/Slajd12.jpg',
            title: 'Slajd12.jpg',
        });

        assert.equal(media.alt, 'Materiał do pytania');
        assert.equal(media.description, 'Materiał do pytania');
    });
});
