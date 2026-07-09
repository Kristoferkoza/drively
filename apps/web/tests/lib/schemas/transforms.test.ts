import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { z } from 'zod';

import {
    createRawSchema,
    dateSchema,
    dateTimeSchema,
} from '@/lib/schemas/transforms';

describe('schema transforms', () => {
    it('parses ISO dates to Date objects', () => {
        const parsed = dateSchema.parse('2026-01-05');

        assert.ok(parsed instanceof Date);
        assert.equal(parsed.toISOString(), '2026-01-05T00:00:00.000Z');
    });

    it('parses offset datetimes to Date objects', () => {
        const parsed = dateTimeSchema.parse('2026-01-05T13:30:00+01:00');

        assert.ok(parsed instanceof Date);
        assert.equal(parsed.toISOString(), '2026-01-05T12:30:00.000Z');
    });

    it('converts snake_case API payloads to camelCase before parsing', () => {
        const schema = createRawSchema(
            z.object({
                firstName: z.string(),
                courseDetails: z.object({
                    licenseCategory: z.string(),
                }),
            }),
        );

        assert.deepEqual(
            schema.parse({
                first_name: 'Ada',
                course_details: { license_category: 'B' },
            }),
            {
                firstName: 'Ada',
                courseDetails: { licenseCategory: 'B' },
            },
        );
    });
});
