import { render, screen } from '@testing-library/react-native';
import { GraduationCap } from 'lucide-react-native';

import { NavRow } from './NavRow';

const noop = () => {};

describe('NavRow', () => {
    it('centres a one-line row instead of pinning it to the top', () => {
        // Most destinations ("Teoria", "Strefa kierowcy", ...) carry no
        // description, and a taller min-height row must not leave that single
        // line sitting at the top with empty space below it.
        render(<NavRow icon={GraduationCap} label="Teoria" onPress={noop} />);

        const row = String(screen.getByRole('button').props.className ?? '');
        expect(row).toContain('items-center');
        expect(row).not.toContain('items-start');
    });

    it('keeps a two-line row pinned to the top, icon beside the label', () => {
        render(
            <NavRow
                icon={GraduationCap}
                label="Teoria"
                description="12 z 30 godzin"
                onPress={noop}
            />,
        );

        const row = String(screen.getByRole('button').props.className ?? '');
        expect(row).toContain('items-start');
        expect(row).not.toContain('items-center');
    });
});
