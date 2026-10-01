import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

// Paths are literal against the runner's cwd (`apps/web`).
const read = (path: string) => readFileSync(path, 'utf8');

const walk = (dir: string): string[] =>
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

// A dialog form gets its reset on open and its close after success from
// `useDialogForm`; these two dialogs are not one form with one form action.
const HAND_WIRED = [
    // Two tabs, each its own form and action; the hook closes the container
    // when either one succeeds.
    'src/app/(dashboard)/szkoly/[slug]/calendar/components/BookableSlotEmptyCellAction.tsx',
    // Saves through a call that hands back the updated announcement for the
    // list to swap in place, not a `FormData` action `useDialogForm` can run.
    'src/app/(dashboard)/szkoly/[slug]/szkola/ogloszenia/components/AnnouncementEditDialog.tsx',
].map((path) => join(path));

const DIALOG_HOOK_CALL = /\b(useDialogFormReset|useCloseDialogOnSuccess)\(/;

describe('every dialog form goes through useDialogForm', () => {
    const wiring = walk('src')
        .filter((file) => /\.tsx?$/.test(file))
        .filter((file) => !file.startsWith(join('src', 'hooks')))
        .filter((file) => DIALOG_HOOK_CALL.test(read(file)));

    it('leaves no hand-wired dialog hook outside the named exceptions', () => {
        assert.deepEqual(wiring.sort(), [...HAND_WIRED].sort());
    });

    it('keeps the helper as the one place that wires them', () => {
        const helper = read('src/hooks/use-dialog-form.ts');
        assert.match(helper, /useCloseDialogOnSuccess\(/);
        assert.match(helper, /useDialogFormReset\(/);
    });
});
