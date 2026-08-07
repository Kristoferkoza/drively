import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

import { fireEvent, render, screen } from '@testing-library/react-native';

import { Chip } from './Chip';

const noop = () => {};

describe('Chip', () => {
    it('renders its label', () => {
        render(<Chip label="Aktywni" selected={false} onPress={noop} />);
        expect(screen.getByText('Aktywni')).toBeTruthy();
    });

    it('reports the press', () => {
        const onPress = jest.fn();
        render(<Chip label="Aktywni" selected={false} onPress={onPress} />);
        fireEvent.press(screen.getByRole('button'));
        expect(onPress).toHaveBeenCalledTimes(1);
    });

    it.each([true, false])('announces selected=%s', (selected) => {
        render(<Chip label="Aktywni" selected={selected} onPress={noop} />);
        expect(screen.getByRole('button').props.accessibilityState).toEqual(
            expect.objectContaining({ selected }),
        );
    });

    it('announces a disabled chip and swallows the press', () => {
        const onPress = jest.fn();
        render(
            <Chip label="Data" selected={false} disabled onPress={onPress} />,
        );
        expect(screen.getByRole('button').props.accessibilityState).toEqual(
            expect.objectContaining({ disabled: true }),
        );
        fireEvent.press(screen.getByRole('button'));
        expect(onPress).not.toHaveBeenCalled();
    });

    it('names itself after the visible label by default', () => {
        render(<Chip label="Zamknięte" selected={false} onPress={noop} />);
        expect(screen.getByLabelText('Zamknięte')).toBeTruthy();
    });

    it('takes an explicit name when the pill shows a bare code', () => {
        render(
            <Chip
                label="B"
                accessibilityLabel="Kategoria B"
                selected={false}
                onPress={noop}
            />,
        );
        expect(screen.getByLabelText('Kategoria B')).toBeTruthy();
    });
});

/**
 * The reason this component was extracted, pinned as source shape.
 *
 * A rendered assertion cannot carry it: NativeWind resolves the utility class
 * into a style at runtime, so a test that reads back a height would be checking
 * the mock rather than the rule. What regresses here is somebody hand-writing a
 * fourteenth pill, and that is visible in the source and nowhere else.
 */
describe('the 44 px touch floor', () => {
    const mobileRoot = join(__dirname, '..', '..', '..');
    const PILL = 'rounded-full border';

    const sourceFiles = ['app', 'src'].flatMap((dir) =>
        readdirSync(join(mobileRoot, dir), {
            recursive: true,
            withFileTypes: true,
        })
            .filter(
                (entry) =>
                    entry.isFile() &&
                    entry.name.endsWith('.tsx') &&
                    !entry.name.endsWith('.test.tsx'),
            )
            .map((entry) => join(entry.parentPath, entry.name)),
    );

    it('is declared by the chip itself', () => {
        const source = readFileSync(join(__dirname, 'Chip.tsx'), 'utf8');
        expect(source).toContain(`min-h-[44px] justify-center ${PILL}`);
    });

    /**
     * `min-h-11` reads as 44 and measures 38.5.
     *
     * NativeWind resolves `rem` against a root size of 14 on native, so the
     * spacing-scale class (2.75rem) lands five and a half points under the
     * floor. Six touch targets used it and every review passed them, because
     * the name says forty-four. An arbitrary value carries the pixels through.
     */
    it('is never spelled with the rem-based spacing scale', () => {
        // Comments are stripped first: the files that explain this trap name the
        // class on purpose, and a guard that fails on its own documentation
        // teaches the next person to delete the documentation.
        const withoutComments = (source: string) =>
            source
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .replace(/^\s*\/\/.*$/gm, '');

        const offenders = sourceFiles
            .filter((file) =>
                /min-[hw]-11\b/.test(
                    withoutComments(readFileSync(file, 'utf8')),
                ),
            )
            .map((file) => relative(mobileRoot, file).split(sep).join('/'));

        expect(offenders).toEqual([]);
    });

    it('is not undercut by a hand-written pill somewhere else', () => {
        const offenders = sourceFiles
            .filter((file) => readFileSync(file, 'utf8').includes(PILL))
            .map((file) => relative(mobileRoot, file).split(sep).join('/'));

        expect(offenders).toEqual(['src/components/ui/Chip.tsx']);
    });
});
