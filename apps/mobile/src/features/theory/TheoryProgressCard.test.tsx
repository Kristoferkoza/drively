import { render, screen } from '@testing-library/react-native';

import { TheoryProgressCard } from './TheoryProgressCard';
import { type TheorySummary } from './api';

// QA-MOBILE-027: at the maximum system font scale, the header row ("Twój
// postęp" / "N% skuteczności") and the "Przerobione pytania" row used a
// `flex-row justify-between` layout with no wrap allowance. React Native does
// not wrap or shrink flex children by default (unlike the web flexbox
// default), so once the label and value stopped fitting side by side the
// value was hard-clipped against the card edge with no ellipsis. Both rows
// now carry `flex-wrap` so the value drops to its own line instead.
//
// NativeWind resolves `className` into real styles only inside the native
// runtime; this Jest environment (no device) never runs that resolution, so
// asserting on the rendered `style` prop would trivially pass either way.
// Asserting on the authored `className` of the nearest ancestor row `View`
// is the honest, statically verifiable check available here (see
// apps/mobile/CLAUDE.md, "no device" caveat).

const summary = (overrides: Partial<TheorySummary> = {}): TheorySummary => ({
    totalQuestions: 500,
    answeredQuestions: 320,
    accuracy: 52,
    mistakesCount: 12,
    examAttemptsCount: 3,
    bestExamScore: 68,
    lastExamScore: 68,
    ...overrides,
});

type TestInstance = ReturnType<typeof screen.getByText>;

function typeName(instance: TestInstance): string | undefined {
    const { type } = instance;
    if (typeof type === 'string') return type;
    return (
        (type as { displayName?: string; name?: string }).displayName ??
        (type as { name?: string }).name
    );
}

// Climbs from a Text node to its nearest ancestor `View` (the row container),
// regardless of how many composite wrapper layers NativeWind interposes.
function rowClassName(label: TestInstance): string | undefined {
    let node = label.parent;
    while (node) {
        if (typeName(node) === 'View') {
            return node.props.className as string | undefined;
        }
        node = node.parent;
    }
    return undefined;
}

describe('TheoryProgressCard', () => {
    it('shows the accuracy in the header row', () => {
        render(<TheoryProgressCard summary={summary({ accuracy: 52 })} />);
        expect(screen.getByText('52% skuteczności')).toBeTruthy();
    });

    it('lets the header row wrap instead of clipping the accuracy value', () => {
        render(<TheoryProgressCard summary={summary()} />);
        const label = screen.getByText('Twój postęp');
        expect(rowClassName(label)).toContain('flex-wrap');
    });

    it('lets the "Przerobione pytania" row wrap instead of clipping the count', () => {
        render(<TheoryProgressCard summary={summary()} />);
        const label = screen.getByText('Przerobione pytania');
        expect(rowClassName(label)).toContain('flex-wrap');
    });
});
