import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { describe, it } from 'node:test';

const PRIMITIVE = 'src/components/detail-list/DetailList.tsx';

// The files under `src` that write a `<dt>` or a `<dl` literally.
const filesWith = (needle: string): string[] => {
    try {
        return execFileSync('git', ['grep', '-l', needle, '--', 'src'], {
            encoding: 'utf8',
        })
            .split(/\r?\n/)
            .filter(Boolean);
    } catch (error) {
        // `git grep` exits 1 when nothing matches, which is the answer here.
        if ((error as { status?: number }).status === 1) return [];
        throw error;
    }
};

describe('DetailList is the only definition list', () => {
    it('no other file under src writes a <dt>', () => {
        // Before the primitive, sixteen files wrote the same label-and-value
        // pair by hand, thirteen with the identical muted text-xs label, and
        // StaticTable kept a fourth shape of its own on the phone card.
        assert.deepEqual(filesWith('<dt'), [PRIMITIVE]);
    });

    it('no other file under src writes a <dl', () => {
        assert.deepEqual(filesWith('<dl'), [PRIMITIVE]);
    });
});
