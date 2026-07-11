import { type ZodType } from 'zod';

// Validate a test fixture against the same Zod schema the feature uses, so a
// fixture that drifts from the real API shape fails loudly at the test boundary
// instead of silently passing a stale shape. Returns the parsed (typed) value.
export function parseFixture<T>(schema: ZodType<T>, data: unknown): T {
    return schema.parse(data);
}
