import { render, screen } from '@testing-library/react-native';

import { TheoryAccessCard } from './TheoryAccessCard';
import { type TheoryAccess } from './api';

// QA-MOBILE-027: this header row shares the exact unguarded
// `flex-row justify-between` pattern found and screenshotted on
// TheoryProgressCard's header. It now carries the same `flex-wrap` fix; see
// TheoryProgressCard.test.tsx for why the check targets `className` rather
// than the rendered `style` (NativeWind class resolution does not run in this
// Jest environment).

const access = (overrides: Partial<TheoryAccess> = {}): TheoryAccess => ({
    hasTheoryAccess: false,
    hasPremiumAccess: false,
    freeExamAttemptsPerDay: 1,
    freeExamAttemptsRemainingToday: 1,
    canCreateExamSession: true,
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

describe('TheoryAccessCard', () => {
    it('shows the free daily limit when locked', () => {
        render(<TheoryAccessCard access={access()} />);
        expect(screen.getByText('Dzisiejszy darmowy limit')).toBeTruthy();
    });

    it('lets the free-limit header row wrap instead of clipping the count', () => {
        render(<TheoryAccessCard access={access()} />);
        const label = screen.getByText('Dzisiejszy darmowy limit');
        expect(rowClassName(label)).toContain('flex-wrap');
    });
});
