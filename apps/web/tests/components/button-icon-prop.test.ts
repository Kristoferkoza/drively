import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

/**
 * A button's glyph belongs to the button, not to the call site.
 *
 * `Button` takes `icon` as a component reference and renders it through
 * ButtonGlyph, which is the single place that decides the size, `shrink-0`,
 * `text-current` and `aria-hidden`. Passing the icon as a child instead means
 * every call site repeats those four decisions and, in practice, gets one of them
 * wrong: of the 229 sites this rule was written against, 87 had no `shrink-0`, so
 * the glyph squeezed as soon as the label needed the room.
 *
 * The same prop is also what makes `loading` work, because the spinner takes the
 * glyph's place. A glyph passed as a child cannot be swapped for it, which is why
 * 43 of those call sites had hand-written `{pending ? <Spinner /> : <Icon />}`.
 */
const SRC = join(process.cwd(), 'src');

const walk = (dir: string): string[] =>
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Walks `src`, a repo-local tree, never a user-supplied path.
    readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
        const full = join(dir, entry.name);
        return entry.isDirectory() ? walk(full) : [full];
    });

/** End of the JSX element opening at `open`, counting nested same-name tags. */
const elementEnd = (source: string, open: number, tag: string): number => {
    const gt = source.indexOf('>', open);
    if (gt === -1) return source.length;
    if (source[gt - 1] === '/') return gt + 1;

    // eslint-disable-next-line security/detect-non-literal-regexp -- the tag is a literal from this file, never external data
    const opener = new RegExp(`<${tag}\\b`, 'g');
    const closer = `</${tag}>`;
    let depth = 1;
    let cursor = gt + 1;

    while (depth > 0 && cursor < source.length) {
        const nextClose = source.indexOf(closer, cursor);
        if (nextClose === -1) return source.length;
        opener.lastIndex = cursor;
        const nextOpen = opener.exec(source);
        if (nextOpen && nextOpen.index < nextClose) {
            depth += 1;
            cursor = nextOpen.index + 1;
            continue;
        }
        depth -= 1;
        cursor = nextClose + closer.length;
    }

    return cursor;
};

const lucideImports = (source: string): string[] => {
    const names: string[] = [];
    for (const statement of source.matchAll(
        /import\s*\{([^}]*)\}\s*from\s*'lucide-react'/g,
    )) {
        for (const entry of statement[1].split(',')) {
            const local = entry
                .trim()
                .split(/\s+as\s+/)
                .pop()
                ?.trim();
            if (local) names.push(local);
        }
    }
    return names;
};

const offenders = (): string[] => {
    const found: string[] = [];

    for (const file of walk(SRC)) {
        if (!file.endsWith('.tsx')) continue;
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `walk` above, not from input.
        const source = readFileSync(file, 'utf8');
        if (!source.includes('<Button')) continue;

        const icons = lucideImports(source);
        if (!icons.length) continue;

        for (const match of source.matchAll(/<Button\b/g)) {
            const end = elementEnd(source, match.index, 'Button');
            const attrsEnd = source.indexOf('>', match.index);
            if (attrsEnd === -1 || attrsEnd > end) continue;
            const body = source.slice(attrsEnd + 1, end);

            const rendered = icons.filter((name) =>
                // eslint-disable-next-line security/detect-non-literal-regexp -- the name comes from an import statement in the repo, not from input
                new RegExp(`<${name}\\b`).test(body),
            );
            if (!rendered.length) continue;

            const line = source.slice(0, match.index).split('\n').length;
            found.push(
                `${file.slice(process.cwd().length + 1)}:${line} renders <${rendered.join('>, <')}> as a child; pass icon={${rendered[0]}} instead`,
            );
        }
    }

    return found;
};

describe('a button gets its glyph through the icon prop', () => {
    const found = offenders();

    it('scans the tree, so a silent zero cannot pass this file', () => {
        const buttons = walk(SRC).filter(
            (file) =>
                file.endsWith('.tsx') &&
                // eslint-disable-next-line security/detect-non-literal-fs-filename -- Repo-local path from `walk`.
                readFileSync(file, 'utf8').includes('<Button'),
        );

        assert.ok(
            buttons.length > 100,
            `expected the product to be full of buttons, found ${buttons.length} files`,
        );
    });

    it('never renders a lucide icon as a child of Button', () => {
        assert.deepEqual(
            found,
            [],
            `these call sites decide the glyph size themselves:\n${found.join('\n')}`,
        );
    });
});

describe('the pending state is announced, not just spun', () => {
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Two fixed repo paths.
    const button = readFileSync(join(SRC, 'components/ui/button.tsx'), 'utf8');
    // eslint-disable-next-line security/detect-non-literal-fs-filename -- Two fixed repo paths.
    const spinner = readFileSync(
        join(SRC, 'components/ui/spinner.tsx'),
        'utf8',
    );

    /**
     * The 43 buttons that used to write `{pending ? <Spinner /> : <Icon />}` by
     * hand were passing `Spinner`, which carries `role="status"` and the Polish
     * name "Ładowanie". Moving them onto the `loading` prop is only
     * behaviour-preserving while the prop's own spinner says the same thing:
     * `aria-busy` does not cover it, because a loading button is disabled and its
     * state is never read.
     */
    it('gives the button spinner the same announcement the standalone one has', () => {
        const glyph = button.slice(
            button.indexOf('if (loading)'),
            button.indexOf('if (!Icon)'),
        );

        assert.ok(glyph.includes('role="status"'), 'spinner needs role=status');
        assert.match(glyph, /aria-label="Ładowanie"/);
        assert.ok(
            !glyph.includes('aria-hidden'),
            'a hidden spinner is a silent pending state',
        );
        assert.match(spinner, /aria-label="Ładowanie"/);
    });

    it('keeps the reduced-motion kill switch on the spinner', () => {
        assert.match(button, /animate-spin motion-reduce:animate-none/);
    });
});
