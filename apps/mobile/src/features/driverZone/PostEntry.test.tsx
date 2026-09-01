import { fireEvent, renderWithProviders, screen } from '@/test';

import { PostColumnHeader, PostLead, PostRow } from './PostEntry';
import { driverZonePostSchema, type DriverZonePost } from './api';

const material = (overrides: Partial<DriverZonePost> = {}): DriverZonePost =>
    driverZonePostSchema.parse({
        uuid: '744e45e1-7c53-4673-ad37-7cafdd5a5950',
        kind: 'EDUCATIONAL_MATERIAL',
        title: 'Pakiet premium: teoria i testy próbne kat. B',
        excerpt: 'Płatny pakiet powtórkowy z testami próbnymi.',
        materialTypeLabel: 'Kurs online',
        estimatedLearningMinutes: 120,
        licenseCategory: 'B',
        isSaved: true,
        ...overrides,
    });

const legalUpdate = (): DriverZonePost =>
    driverZonePostSchema.parse({
        uuid: '8e53f6b7-5d8f-49d2-a975-9b713810d973',
        kind: 'LEGAL_UPDATE',
        title: 'Nowe zasady dokumentów wymaganych przed egzaminem WORD',
        authorName: 'Redakcja Drively',
        effectiveFrom: '2026-08-07',
    });

const noop = () => {};

describe('PostLead', () => {
    it('marks an entry that is already on the reader list', () => {
        // The lead is the newest entry, which is the one a returning reader is
        // most likely to have saved last session. The mark went missing here
        // once while the screen reader carried on announcing it.
        renderWithProviders(<PostLead post={material()} onPress={noop} />);

        expect(screen.getByText('Zapisane')).toBeTruthy();
    });

    it('leaves an unsaved entry unmarked', () => {
        renderWithProviders(
            <PostLead post={material({ isSaved: false })} onPress={noop} />,
        );

        expect(screen.queryByText('Zapisane')).toBeNull();
    });

    it('announces the mark it shows, and nothing it does not', () => {
        renderWithProviders(<PostLead post={material()} onPress={noop} />);
        expect(screen.getByLabelText(/Zapisane$/)).toBeTruthy();

        screen.unmount();

        renderWithProviders(
            <PostLead post={material({ isSaved: false })} onPress={noop} />,
        );
        expect(screen.queryByLabelText(/Zapisane/)).toBeNull();
    });

    it('names its own fact, having no column header above it', () => {
        renderWithProviders(<PostLead post={legalUpdate()} onPress={noop} />);

        expect(
            screen.getByText('Obowiązuje od 07.08.2026 · Redakcja Drively'),
        ).toBeTruthy();
    });
});

describe('PostRow', () => {
    it('marks a saved entry while browsing the catalogue', () => {
        renderWithProviders(<PostRow post={material()} onPress={noop} />);

        expect(screen.getByText('Zapisane')).toBeTruthy();
    });

    it('withholds the mark on the saved list, where every row is saved', () => {
        // A mark every row carries marks the rule, not the exception, and says
        // the same thing as the screen title once per line.
        renderWithProviders(
            <PostRow post={material()} showSaved={false} onPress={noop} />,
        );

        expect(screen.queryByText('Zapisane')).toBeNull();
        expect(screen.queryByLabelText(/Zapisane/)).toBeNull();
    });

    it('puts the scanned fact in its column and keeps it out of the line under the title', () => {
        renderWithProviders(<PostRow post={material()} onPress={noop} />);

        expect(screen.getByText('120 min')).toBeTruthy();
        expect(screen.getByText('Kurs online · kat. B')).toBeTruthy();
    });

    it('puts a date in the same column for a legal update', () => {
        renderWithProviders(<PostRow post={legalUpdate()} onPress={noop} />);

        expect(screen.getByText('07.08.2026')).toBeTruthy();
        expect(screen.getByText('Redakcja Drively')).toBeTruthy();
    });

    it('leaves the excerpt to the lead card', () => {
        renderWithProviders(<PostRow post={material()} onPress={noop} />);

        expect(
            screen.queryByText('Płatny pakiet powtórkowy z testami próbnymi.'),
        ).toBeNull();
    });

    it('opens the entry when pressed', () => {
        const onPress = jest.fn();
        renderWithProviders(<PostRow post={material()} onPress={onPress} />);

        fireEvent.press(screen.getByRole('button'));

        expect(onPress).toHaveBeenCalled();
    });
});

describe('PostColumnHeader', () => {
    it('names the column a legal update fills', () => {
        renderWithProviders(
            <PostColumnHeader title="Wcześniejsze" kind="LEGAL_UPDATE" />,
        );

        expect(screen.getByText('Wcześniejsze')).toBeTruthy();
        expect(screen.getByText('Obowiązuje od')).toBeTruthy();
    });

    it('names the column a material fills', () => {
        renderWithProviders(
            <PostColumnHeader title="Materiał" kind="EDUCATIONAL_MATERIAL" />,
        );

        expect(screen.getByText('Czas')).toBeTruthy();
    });
});
