import Link from 'next/link';

import { formatMoney } from '@/lib/formatters/money';
import { schoolRoutes } from '@/lib/routes';
import { formatCountPl } from '@/utils/pluralizePl';

import type { ReceivablesAging } from './analytics-schemas';

/**
 * What the school is owed, and for how long (L26-AN-10 slice 3/8, AN-011).
 *
 * Every bucket links to exactly the students it counted: the backend filters
 * the list with the same date range it summed, so a bucket reading eleven
 * students opens a list of eleven.
 *
 * The head count and the amount answer different questions on purpose. Three
 * overdue instalments are one person somebody has to call, and three amounts
 * that have to be added up.
 */
export const ReceivablesAgingSection = ({
    aging,
    schoolSlug,
}: {
    aging: ReceivablesAging;
    schoolSlug: string;
}) => {
    const widest = Math.max(...aging.buckets.map((bucket) => bucket.amount), 1);

    return (
        <section className="bg-card space-y-3 rounded-lg border p-4">
            <div className="space-y-1">
                <h2 className="font-heading text-sm font-bold">
                    Należności według wieku
                </h2>
                <p className="text-muted-foreground text-xs">
                    Uzgodnione raty, które nie zostały opłacone. Nieudana próba
                    płatności nie jest tu zaległością: liczy się termin rat i
                    to, czy pieniądze wpłynęły. Kliknij koszyk, żeby zobaczyć
                    tych kursantów.
                </p>
            </div>

            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1 text-sm">
                <span>
                    Po terminie{' '}
                    <span className="font-bold tabular-nums">
                        {formatMoney(aging.overdueAmount)}
                    </span>
                </span>
                <span className="text-muted-foreground text-xs">
                    u{' '}
                    {formatCountPl(aging.overdueStudentCount, {
                        one: 'kursanta',
                        few: 'kursantów',
                        many: 'kursantów',
                    })}
                </span>
                <span className="text-muted-foreground text-xs">
                    razem z niewymagalnymi {formatMoney(aging.totalAmount)}
                </span>
            </div>

            <ol className="space-y-2">
                {aging.buckets.map((bucket) => (
                    <li key={bucket.bucket} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                            {bucket.studentCount > 0 ? (
                                <Link
                                    href={`${schoolRoutes.students.format({ schoolSlug })}?naleznosci=${bucket.bucket}`}
                                    className="hover:text-primary underline-offset-4 hover:underline"
                                >
                                    {bucket.label}
                                </Link>
                            ) : (
                                <span className="text-muted-foreground">
                                    {bucket.label}
                                </span>
                            )}
                            <span className="flex items-baseline gap-2">
                                <span className="font-bold tabular-nums">
                                    {formatMoney(bucket.amount)}
                                </span>
                                <span className="text-muted-foreground text-xs tabular-nums">
                                    {bucket.studentCount} kurs.
                                </span>
                            </span>
                        </div>
                        <div
                            className="bg-muted h-2 rounded-full"
                            aria-hidden="true"
                        >
                            <div
                                className="bg-primary h-2 rounded-full"
                                style={{
                                    width: `${Math.round((bucket.amount / widest) * 100)}%`,
                                }}
                            />
                        </div>
                    </li>
                ))}
            </ol>
        </section>
    );
};
