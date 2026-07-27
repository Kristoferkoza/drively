'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CircleAlert, Wallet } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { formatMoney } from '@/lib/formatters/money';
import type { FormState } from '@/types/formState';

import { markStudentInstallmentPaid } from '../lib/actions';
import type { CourseInstallmentSummary } from '../lib/installmentSchemas';
import { StudentInstallmentForm } from './StudentInstallmentForm';

const INITIAL_STATE: FormState = { success: false };

/**
 * The instalment schedule for one course (L26-FIN-02).
 *
 * An overdue instalment is stated plainly and never blocks anything: the school
 * decides whether to keep teaching, and a product that refuses over a few days'
 * delay damages the relationship without improving the cash flow.
 */
export const StudentInstallmentsCard = ({
    summary,
    schoolSlug,
    courseUuid,
    canManage,
}: {
    summary: CourseInstallmentSummary | null;
    schoolSlug: string;
    courseUuid: string;
    canManage: boolean;
}) => {
    const router = useRouter();
    const [payState, payAction, paying] = useActionState(
        markStudentInstallmentPaid,
        INITIAL_STATE,
    );

    useFormStateToast(payState, { onSuccess: () => router.refresh() });

    if (!summary) return null;

    return (
        <div className="bg-card space-y-4 rounded-sm border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-sm font-bold">
                        Raty i wpłaty
                    </h2>
                    <p className="text-muted-foreground text-xs">
                        Harmonogram uzgodniony ze szkołą. Wpłaty gotówką i
                        przelewem odnotowuje biuro.
                    </p>
                </div>
                {summary.overdueCount > 0 && (
                    <Badge variant="destructive">
                        Zaległe: {summary.overdueCount}
                    </Badge>
                )}
            </div>

            {summary.overdueCount > 0 && (
                <p className="text-destructive flex items-start gap-2 text-sm">
                    <CircleAlert
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        Zaległość {formatMoney(summary.overdueAmount)}. To
                        ostrzeżenie — jazdy planujesz dalej, decyzję o
                        wstrzymaniu szkolenia podejmuje szkoła.
                    </span>
                </p>
            )}

            {summary.installments.length === 0 ? (
                <EmptyState
                    icon={Wallet}
                    title="Brak uzgodnionych rat"
                    description="Dodaj raty, jeśli kursant płaci w częściach."
                    variant="inline"
                />
            ) : (
                <>
                    <dl className="grid gap-2 text-sm tabular-nums sm:grid-cols-3">
                        <div>
                            <dt className="text-muted-foreground text-xs">
                                Uzgodniono
                            </dt>
                            <dd className="font-bold">
                                {formatMoney(summary.totalAmount)}
                            </dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-xs">
                                Wpłacono
                            </dt>
                            <dd>{formatMoney(summary.paidAmount)}</dd>
                        </div>
                        <div>
                            <dt className="text-muted-foreground text-xs">
                                Pozostało
                            </dt>
                            <dd>{formatMoney(summary.outstandingAmount)}</dd>
                        </div>
                    </dl>

                    <ul className="space-y-2">
                        {summary.installments.map((installment) => (
                            <li
                                key={installment.uuid}
                                className="bg-muted/50 flex flex-wrap items-center justify-between gap-2 rounded-none px-3 py-2 text-sm"
                            >
                                <div>
                                    <p className="font-bold tabular-nums">
                                        {formatMoney(installment.amount)}
                                    </p>
                                    <p className="text-muted-foreground text-xs">
                                        Termin:{' '}
                                        <DateTime
                                            date={installment.dueOn}
                                            format="date"
                                        />
                                        {installment.note
                                            ? ` · ${installment.note}`
                                            : ''}
                                    </p>
                                </div>
                                {installment.isPaid ? (
                                    <Badge variant="success">
                                        Opłacona
                                        {installment.paidAt ? ' ' : ''}
                                        {installment.paidAt && (
                                            <DateTime
                                                date={installment.paidAt}
                                                format="date"
                                            />
                                        )}
                                    </Badge>
                                ) : (
                                    <div className="flex items-center gap-2">
                                        {installment.isOverdue && (
                                            <Badge variant="destructive">
                                                Po terminie
                                            </Badge>
                                        )}
                                        {canManage && (
                                            <form action={payAction}>
                                                <input
                                                    type="hidden"
                                                    name="schoolSlug"
                                                    value={schoolSlug}
                                                />
                                                <input
                                                    type="hidden"
                                                    name="courseUuid"
                                                    value={courseUuid}
                                                />
                                                <input
                                                    type="hidden"
                                                    name="installmentUuid"
                                                    value={installment.uuid}
                                                />
                                                <Button
                                                    type="submit"
                                                    size="sm"
                                                    variant="outline"
                                                    disabled={paying}
                                                >
                                                    {paying && <Spinner />}
                                                    Odnotuj wpłatę
                                                </Button>
                                            </form>
                                        )}
                                    </div>
                                )}
                            </li>
                        ))}
                    </ul>
                </>
            )}

            {canManage && (
                <div className="border-t pt-3">
                    <StudentInstallmentForm
                        schoolSlug={schoolSlug}
                        courseUuid={courseUuid}
                    />
                </div>
            )}
        </div>
    );
};
