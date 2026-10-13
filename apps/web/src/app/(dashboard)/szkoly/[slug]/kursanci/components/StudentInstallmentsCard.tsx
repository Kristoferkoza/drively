'use client';

import { useActionState } from 'react';
import { useRouter } from 'next/navigation';

import { Banknote, CircleAlert, Trash2, Undo2, Wallet } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { RecordRow } from '@/components/RecordRow';
import { DetailItem, DetailList } from '@/components/detail-list';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { formatInstallmentCoverage } from '@/lib/course-installments';
import { formatMoney } from '@/lib/formatters/money';
import type { FormState } from '@/types/form-state';

import { getInstallmentsEmptyDescription } from '../../shared/lib/empty-states';
import {
    deleteStudentInstallment,
    markStudentInstallmentPaid,
    unmarkStudentInstallmentPaid,
} from '../lib/actions/installments';
import { STUDENT_INSTALLMENTS_ANCHOR } from '../lib/constants';
import { getRecordPaymentCopy } from '../lib/installment-payment-copy';
import type { CourseInstallmentSummary } from '../lib/schemas/installment';
import { StudentInstallmentDialog } from './StudentInstallmentDialog';

const INITIAL_STATE: FormState = { success: false };

/** The submit button is portalled outside the `<form>`, so it targets the form by id. */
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
    variant,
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
    /** `destructive` for undoing a payment or deleting an instalment; recording one stays default. */
    variant?: 'default' | 'destructive';
}) => (
    <form id={formId} action={formAction}>
        <input type="hidden" name="schoolSlug" value={schoolSlug} />
        <input type="hidden" name="courseUuid" value={courseUuid} />
        <input type="hidden" name="installmentUuid" value={installmentUuid} />

        <ConfirmDialog
            variant={variant}
            trigger={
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
            }
            title={dialogTitle}
            description={dialogDescription}
            confirmLabel={confirmLabel}
            form={formId}
        />
    </form>
);

/** An overdue instalment never blocks anything: the school decides whether to keep teaching. */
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
        <DetailSectionCard
            id={STUDENT_INSTALLMENTS_ANCHOR}
            loose
            header={
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <DetailSectionTitle>Harmonogram rat</DetailSectionTitle>
                        <p className="text-muted-foreground text-xs">
                            Raty uzgodnione ze szkołą. Wpłaty gotówką i
                            przelewem odnotowuje biuro.
                        </p>
                    </div>
                    {summary.overdueCount > 0 && (
                        <Badge variant="destructive">
                            Zaległe: {summary.overdueCount}
                        </Badge>
                    )}
                </div>
            }
        >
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
                    description={getInstallmentsEmptyDescription(canManage)}
                    variant="inline"
                />
            ) : (
                <>
                    <DetailList columns={3} className="tabular-nums">
                        <DetailItem
                            label="Uzgodniono"
                            valueClassName="font-bold"
                        >
                            {formatMoney(summary.totalAmount)}
                        </DetailItem>
                        <DetailItem label="Wpłacono">
                            {formatMoney(summary.paidAmount)}
                        </DetailItem>
                        <DetailItem label="Pozostało">
                            {formatMoney(summary.outstandingAmount)}
                        </DetailItem>
                    </DetailList>
                    {summary.totalAmount > 0 && (
                        <p className="text-muted-foreground text-sm tabular-nums">
                            Raty pokrywają {formatInstallmentCoverage(summary)}.
                        </p>
                    )}

                    <ul className="space-y-2">
                        {summary.installments.map((installment) => (
                            <RecordRow as="li" key={installment.uuid}>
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
                                                variant="destructive"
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
                                                <StudentInstallmentDialog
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
                                                    variant="destructive"
                                                />
                                                {/* Money, so it asks first, like undoing a payment does. */}
                                                <ConfirmInstallmentAction
                                                    formId={`pay-installment-${installment.uuid}`}
                                                    formAction={payAction}
                                                    schoolSlug={schoolSlug}
                                                    courseUuid={courseUuid}
                                                    installmentUuid={
                                                        installment.uuid
                                                    }
                                                    pending={paying}
                                                    icon={Banknote}
                                                    label="Odnotuj wpłatę"
                                                    dialogTitle={
                                                        getRecordPaymentCopy(
                                                            installment,
                                                        ).title
                                                    }
                                                    dialogDescription={
                                                        getRecordPaymentCopy(
                                                            installment,
                                                        ).description
                                                    }
                                                    confirmLabel="Odnotuj wpłatę"
                                                />
                                            </>
                                        )}
                                    </div>
                                )}
                            </RecordRow>
                        ))}
                    </ul>
                </>
            )}

            {canManage && (
                <div className="border-t pt-3">
                    <StudentInstallmentDialog
                        schoolSlug={schoolSlug}
                        courseUuid={courseUuid}
                    />
                </div>
            )}
        </DetailSectionCard>
    );
};
