import { reviewSchema } from '@/features/reviews/api';
import { renderWithProviders, screen } from '@/test';

import { ReviewRow } from './ReviewRow';

const makeReview = (overrides: Record<string, unknown>) =>
    reviewSchema.parse({
        uuid: 'r-1',
        authorName: 'Jan K.',
        authorAvatarUrl: null,
        category: 'B',
        categoryName: 'Prawo jazdy kat. B',
        rating: 5,
        date: '2026-06-01',
        comment: 'Świetna szkoła',
        status: 'PUBLIC',
        statusLabel: 'Publiczna',
        ...overrides,
    });

describe('ReviewRow', () => {
    it('shows author, comment and the rating for screen readers', () => {
        renderWithProviders(<ReviewRow review={makeReview({})} />);

        expect(screen.getByText('Jan K.')).toBeTruthy();
        expect(screen.getByText('Świetna szkoła')).toBeTruthy();
        expect(screen.getByLabelText('Ocena 5,0 na 5')).toBeTruthy();
    });

    it('hides the status badge for a public review', () => {
        renderWithProviders(<ReviewRow review={makeReview({})} />);

        expect(screen.queryByText('Publiczna')).toBeNull();
    });

    it('shows the status badge for a pending review', () => {
        renderWithProviders(
            <ReviewRow
                review={makeReview({
                    status: 'PENDING',
                    statusLabel: 'Oczekująca',
                })}
            />,
        );

        expect(screen.getByText('Oczekująca')).toBeTruthy();
    });
});
