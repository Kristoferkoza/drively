'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { CircleAlert, Trash2, Undo2, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import {
    AlertDialog,
    AlertDialogAction,
    AlertDialogCancel,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { formatMoney } from '@/lib/formatters/money';
import type { FormState } from '@/types/formState';

import {
    deleteStudentInstallment,
    markStudentInstallmentPaid,
    unmarkStudentInstallmentPaid,
} from '../lib/actions';
import type { CourseInstallmentSummary } from '../lib/installmentSchemas';
import { StudentInstallmentEditDialog } from './StudentInstallmentEditDialog';
import { StudentInstallmentForm } from './StudentInstallmentForm';

const INITIAL_STATE: FormState = { success: false };

/**
 * A destructive instalment action behind a confirmation dialog (QA-WEB-025).
 *
 * The submit button lives inside `AlertDialogContent`, which Radix renders
 * through a portal outside the `<form>` in the DOM, so it targets the form by
 * id rather than relying on nesting (same trick as `StudentCourseClosureCard`).
 */
const ConfirmInstallmentAction = ({
    formId,
    formAction,
    schoolSlug,
    courseUuid,
    installmentUuid,
    pending,
    icon: Icon,
    label,
    dialogTitle,
    dialogDescription,
    confirmLabel,
}: {
    formId: string;
    formAction: (formData: FormData) => void;
    schoolSlug: string;
    courseUuid: string;
    installmentUuid: string;
    pending: boolean;
    icon: LucideIcon;
    label: string;
    dialogTitle: string;
    dialogDescription: string;
    confirmLabel: string;
}) => (
    <form id={formId} action={formAction}>
        <input type="hidden" name="schoolSlug" value={schoolSlug} />
        <input type="hidden" name="courseUuid" value={courseUuid} />
        <input type="hidden" name="installmentUuid" value={installmentUuid} />

        <AlertDialog>
            <AlertDialogTrigger asChild>
                <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    icon={Icon}
                    disabled={pending}
                >
                    {pending && <Spinner />}
                    {label}
                </Button>
            </AlertDialogTrigger>
            <AlertDialogContent>
                <AlertDialogHeader>
                    <AlertDialogTitle>{dialogTitle}</AlertDialogTitle>
                    <AlertDialogDescription>
                        {dialogDescription}
                    </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel>Anuluj</AlertDialogCancel>
                    <AlertDialogAction type="submit" form={formId}>
                        {confirmLabel}
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    </form>
);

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
    const [unmarkState, unmarkAction, unmarking] = useActionState(
        unmarkStudentInstallmentPaid,
        INITIAL_STATE,
    );
    const [deleteState, deleteAction, deleting] = useActionState(
        deleteStudentInstallment,
        INITIAL_STATE,
    );

    useFormStateToast(payState, { onSuccess: () => router.refresh() });
    useFormStateToast(unmarkState, { onSuccess: () => router.refresh() });
    useFormStateToast(deleteState, { onSuccess: () => router.refresh() });

    if (!summary) return null;

    return (
        <div className="bg-card space-y-4 rounded-lg border p-4">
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
                <p className="text-danger-text flex items-start gap-2 text-sm">
                    <CircleAlert
                        className="mt-0.5 size-4 shrink-0"
                        aria-hidden="true"
                    />
                    <span>
                        Zaległość {formatMoney(summary.overdueAmount)}. To
                        ostrzeżenie, jazdy planujesz dalej, decyzję o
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
                                    <div className="flex items-center gap-2">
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
                                        {canManage && (
                                            <ConfirmInstallmentAction
                                                formId={`unmark-installment-${installment.uuid}`}
                                                formAction={unmarkAction}
                                                schoolSlug={schoolSlug}
                                                courseUuid={courseUuid}
                                                installmentUuid={
                                                    installment.uuid
                                                }
                                                pending={unmarking}
                                                icon={Undo2}
                                                label="Cofnij wpłatę"
                                                dialogTitle="Cofnąć odnotowaną wpłatę?"
                                                dialogDescription="Rata wróci do zaległości do rozliczenia. Poprawiaj to tylko wtedy, gdy wpłata została odnotowana przez pomyłkę."
                                                confirmLabel="Cofnij wpłatę"
                                            />
                                        )}
                                    </div>
                                ) : (
                                    <div className="flex flex-wrap items-center gap-2">
                                        {installment.isOverdue && (
                                            <Badge variant="destructive">
                                                Po terminie
                                            </Badge>
                                        )}
                                        {canManage && (
                                            <>
                                                <StudentInstallmentEditDialog
                                                    schoolSlug={schoolSlug}
                                                    courseUuid={courseUuid}
                                                    installment={installment}
                                                />
                                                <ConfirmInstallmentAction
                                                    formId={`delete-installment-${installment.uuid}`}
                                                    formAction={deleteAction}
                                                    schoolSlug={schoolSlug}
                                                    courseUuid={courseUuid}
                                                    installmentUuid={
                                                        installment.uuid
                                                    }
                                                    pending={deleting}
                                                    icon={Trash2}
                                                    label="Usuń"
                                                    dialogTitle="Usunąć ratę z harmonogramu?"
                                                    dialogDescription="Tej operacji nie można cofnąć. Rata zniknie z harmonogramu i z wydruku umowy."
                                                    confirmLabel="Usuń ratę"
                                                />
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
                                            </>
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
