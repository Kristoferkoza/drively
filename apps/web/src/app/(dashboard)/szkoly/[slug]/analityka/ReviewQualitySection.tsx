import { EmptyState } from '@/components/EmptyState';

import type { ReviewQuality } from './analytics-schemas';

/**
 * How the school's reviews are moving, not just how they stand (AN-012).
 *
 * The rating distribution and the pending/hidden counts stay on the reviews
 * page, where they already are. This adds what was missing: the trend, the
 * comment share and the per-category comparison.
 *
 * Every average is shown with its sample size. An average over two reviews and
 * one over sixty are the same kind of number and deserve very different trust,
 * and hiding the count is how a school ends up acting on noise.
 */
export const ReviewQualitySection = ({
    quality,
}: {
    quality: ReviewQuality;
}) => {
    const best = Math.max(
        ...quality.trend.map((point) => point.reviewCount),
        1,
    );

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Jakość i opinie
                </h2>
                <p className="text-muted-foreground text-xs">
                    Średnia liczona z opinii publicznych, tak samo jak na
                    stronie opinii. Przy każdej średniej stoi liczba opinii, bo
                    średnia z dwóch i z sześćdziesięciu to ta sama liczba o
                    zupełnie innej wadze.
                </p>
            </div>

            {quality.reviewCount === 0 ? (
                <EmptyState
                    title="Brak opinii"
                    description="Szkoła nie ma jeszcze żadnej opinii, więc nie ma czego zestawiać."
                    variant="inline"
                />
            ) : (
                <>
                    <p className="text-sm">
                        <span className="font-bold tabular-nums">
                            {quality.commentShare}%
                        </span>{' '}
                        opinii ma komentarz{' '}
                        <span className="text-muted-foreground text-xs">
                            ({quality.withCommentCount} z {quality.reviewCount})
                        </span>
                    </p>

                    {quality.trend.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Trend średniej ocen
                            </p>
                            <ol className="space-y-1">
                                {quality.trend.map((point) => (
                                    <li key={point.month} className="space-y-1">
                                        <div className="flex items-baseline justify-between gap-3 text-sm">
                                            <span>{point.month}</span>
                                            <span className="flex items-baseline gap-2">
                                                <span className="font-bold tabular-nums">
                                                    {point.averageRating}
                                                </span>
                                                <span className="text-muted-foreground text-xs tabular-nums">
                                                    z {point.reviewCount} opinii
                                                </span>
                                            </span>
                                        </div>
                                        <div
                                            className="bg-muted h-1.5 rounded-full"
                                            aria-hidden="true"
                                        >
                                            <div
                                                className="bg-primary h-1.5 rounded-full"
                                                style={{
                                                    width: `${Math.round((point.reviewCount / best) * 100)}%`,
                                                }}
                                            />
                                        </div>
                                    </li>
                                ))}
                            </ol>
                        </div>
                    )}

                    {quality.byCategory.length > 0 && (
                        <div className="space-y-1 border-t pt-3">
                            <p className="text-sm font-bold">
                                Porównanie kategorii
                            </p>
                            <ul className="space-y-1">
                                {quality.byCategory.map((row) => (
                                    <li
                                        key={row.category}
                                        className="flex items-baseline justify-between gap-3 text-sm"
                                    >
                                        <span>{row.categoryName}</span>
                                        <span className="flex items-baseline gap-2">
                                            <span className="font-bold tabular-nums">
                                                {row.averageRating}
                                            </span>
                                            <span className="text-muted-foreground text-xs tabular-nums">
                                                z {row.reviewCount} opinii
                                            </span>
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </div>
                    )}

                    <div className="space-y-1 border-t pt-3">
                        <p className="text-muted-foreground text-xs">
                            Czego ten raport nie mierzy: czasu obsługi
                            negatywnej opinii (produkt nie zapisuje reakcji) ani
                            kategorii problemów (opinia nie ma ręcznie
                            przypisywanej etykiety). Oba wymagają najpierw
                            zmiany produktowej, nie analitycznej.
                        </p>
                    </div>
                </>
            )}
        </section>
    );
};
