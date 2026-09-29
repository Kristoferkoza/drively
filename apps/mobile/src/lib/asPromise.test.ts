import { asPromise } from '@/lib/asPromise';

describe('asPromise', () => {
    it('resolves with the value the function returns', async () => {
        await expect(asPromise(() => 7)).resolves.toBe(7);
    });

    it('turns a throw into a rejection instead of throwing at the call', async () => {
        // A synchronous throw would fail this line before the assertion runs.
        const pending = asPromise(() => {
            throw new Error('disk full');
        });

        await expect(pending).rejects.toThrow('disk full');
    });
});
