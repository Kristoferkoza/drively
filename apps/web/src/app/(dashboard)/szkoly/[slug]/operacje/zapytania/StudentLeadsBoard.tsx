'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { Mail, MessageSquare, Phone, Trash2 } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import {
    AlertDialog,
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

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { deleteStudentLead, setStudentLeadStatus } from './actions';
import {
    resolveClosedButton,
    resolveContactedButton,
} from './lead-status-actions';
import type { StudentLeadList } from './student-lead-schemas';

const INITIAL_STATE: FormState = { success: false };

/**
 * Inquiries from learners who have not enrolled (L26-MKT-01).
 *
 * A row is a person waiting for a phone call, so the only actions are the ones
 * the front desk actually performs: call them, then say so.
 */
export const StudentLeadsBoard = ({
    leads,
    schoolSlug,
    showClosed,
}: {
    leads: StudentLeadList;
    schoolSlug: string;
    showClosed: boolean;
}) => {
    const router = useRouter();
    const [state, statusAction, pending] = useActionState(
        setStudentLeadStatus,
        INITIAL_STATE,
    );
    useFormStateToast(state, { onSuccess: () => router.refresh() });

    const [deleteState, deleteAction, deletePending] = useActionState(
        deleteStudentLead,
        INITIAL_STATE,
    );
    useFormStateToast(deleteState, { onSuccess: () => router.refresh() });

    // Either action mutates the same row, so both disable every button on the
    // board: a status change firing mid-delete (or the reverse) would race
    // against a row that may no longer exist.
    const busy = pending || deletePending;

    const basePath = schoolRoutes.operationsTab.format({
        schoolSlug,
        tab: 'zapytania',
    });

    return (
        <div className="space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-lg font-bold">
                        Zapytania kursantów
                    </h2>
                    <p className="text-muted-foreground text-sm">
                        Pytania z profilu szkoły i osoby czekające na miejsce w
                        pełnym kursie. Każda z nich czeka na telefon albo
                        e-mail.
                    </p>
                </div>
                <div className="flex flex-wrap gap-2">
                    {leads.waitingCount > 0 && (
                        <Badge variant="secondary">
                            Czeka na miejsce: {leads.waitingCount}
                        </Badge>
                    )}
                    {leads.newCount > 0 && (
                        <Badge variant="default">Nowe: {leads.newCount}</Badge>
                    )}
                </div>
            </div>

            {/* Closed inquiries stay reachable: the board offers "Przywróć",
                and without this switch there was no way to see the rows it
                applies to. */}
            <nav aria-label="Widok zapytań" className="flex flex-wrap gap-2">
                <Button
                    asChild
                    size="sm"
                    variant={showClosed ? 'outline' : 'default'}
                >
                    <Link
                        href={basePath}
                        aria-current={showClosed ? undefined : 'page'}
                    >
                        Do obsługi
                    </Link>
                </Button>
                <Button
                    asChild
                    size="sm"
                    variant={showClosed ? 'default' : 'outline'}
                >
                    <Link
                        href={`${basePath}?zamkniete=1`}
                        aria-current={showClosed ? 'page' : undefined}
                    >
                        Razem z zamkniętymi
                    </Link>
                </Button>
            </nav>

            {leads.leads.length === 0 ? (
                <EmptyState
                    icon={MessageSquare}
                    title="Brak zapytań"
                    description="Tu trafiają pytania z publicznego profilu i zgłoszenia na listę oczekujących. Na razie nikt nie zapytał."
                    variant="inline"
                />
            ) : (
                <ul className="space-y-2">
                    {leads.leads.map((lead) => {
                        const contactedButton = resolveContactedButton(
                            lead.status,
                        );
                        const closedButton = resolveClosedButton(lead.status);

                        return (
                            <li
                                key={lead.uuid}
                                className="bg-card space-y-3 rounded-lg border p-3 text-sm"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <p className="font-bold">
                                        {lead.name}
                                        <span className="text-muted-foreground font-normal">
                                            {lead.isWaitingForSeat
                                                ? ` · ${lead.offerName}`
                                                : ` · kategoria ${lead.category}`}
                                        </span>
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2">
                                        {lead.isWaitingForSeat && (
                                            <Badge
                                                variant="secondary"
                                                showIcon={false}
                                            >
                                                Czeka na miejsce
                                            </Badge>
                                        )}
                                        <Badge
                                            variant={
                                                lead.status === 'NEW'
                                                    ? 'default'
                                                    : 'secondary'
                                            }
                                        >
                                            {lead.statusLabel}
                                        </Badge>
                                    </div>
                                </div>

                                <div className="flex flex-wrap gap-x-4 gap-y-1">
                                    {lead.phone && (
                                        <a
                                            href={`tel:${lead.phone}`}
                                            className="text-primary-text inline-flex items-center gap-1 hover:underline"
                                        >
                                            <Phone
                                                className="size-3"
                                                aria-hidden="true"
                                            />
                                            {lead.phone}
                                        </a>
                                    )}
                                    {lead.email && (
                                        <a
                                            href={`mailto:${lead.email}`}
                                            className="text-primary-text inline-flex items-center gap-1 hover:underline"
                                        >
                                            <Mail
                                                className="size-3"
                                                aria-hidden="true"
                                            />
                                            {lead.email}
                                        </a>
                                    )}
                                </div>

                                {lead.message && (
                                    <p className="text-muted-foreground">
                                        {lead.message}
                                    </p>
                                )}

                                <p className="text-muted-foreground text-xs">
                                    Wpłynęło:{' '}
                                    <DateTime
                                        date={lead.createdAt}
                                        format="datetime"
                                    />
                                    {lead.handledAt && (
                                        <>
                                            {' · obsłużone: '}
                                            <DateTime
                                                date={lead.handledAt}
                                                format="datetime"
                                            />
                                            {lead.handledByName
                                                ? ` przez ${lead.handledByName}`
                                                : ''}
                                        </>
                                    )}
                                </p>

                                <div className="flex flex-wrap gap-2">
                                    <form action={statusAction}>
                                        <input
                                            type="hidden"
                                            name="schoolSlug"
                                            value={schoolSlug}
                                        />
                                        <input
                                            type="hidden"
                                            name="leadUuid"
                                            value={lead.uuid}
                                        />
                                        <input
                                            type="hidden"
                                            name="status"
                                            value={contactedButton.targetStatus}
                                        />
                                        <Button
                                            type="submit"
                                            size="sm"
                                            variant="outline"
                                            disabled={busy}
                                        >
                                            {contactedButton.label}
                                        </Button>
                                    </form>
                                    <form action={statusAction}>
                                        <input
                                            type="hidden"
                                            name="schoolSlug"
                                            value={schoolSlug}
                                        />
                                        <input
                                            type="hidden"
                                            name="leadUuid"
                                            value={lead.uuid}
                                        />
                                        <input
                                            type="hidden"
                                            name="status"
                                            value={closedButton.targetStatus}
                                        />
                                        <Button
                                            type="submit"
                                            size="sm"
                                            variant="outline"
                                            disabled={busy}
                                        >
                                            {closedButton.label}
                                        </Button>
                                    </form>
                                    <AlertDialog>
                                        <AlertDialogTrigger asChild>
                                            <Button
                                                type="button"
                                                size="sm"
                                                variant="ghost"
                                                icon={Trash2}
                                                disabled={busy}
                                            >
                                                Usuń dane
                                            </Button>
                                        </AlertDialogTrigger>
                                        <AlertDialogContent>
                                            <AlertDialogHeader>
                                                <AlertDialogTitle>
                                                    Usunąć zapytanie od{' '}
                                                    {lead.name}?
                                                </AlertDialogTitle>
                                                <AlertDialogDescription>
                                                    Imię, kontakt i treść
                                                    wiadomości zostaną trwale
                                                    usunięte z listy zapytań,
                                                    niezależnie od
                                                    dwudziestoczteromiesięcznego
                                                    okresu przechowywania. Tej
                                                    operacji nie można cofnąć.
                                                </AlertDialogDescription>
                                            </AlertDialogHeader>
                                            <AlertDialogFooter>
                                                <AlertDialogCancel>
                                                    Anuluj
                                                </AlertDialogCancel>
                                                <form action={deleteAction}>
                                                    <input
                                                        type="hidden"
                                                        name="schoolSlug"
                                                        value={schoolSlug}
                                                    />
                                                    <input
                                                        type="hidden"
                                                        name="leadUuid"
                                                        value={lead.uuid}
                                                    />
                                                    <Button
                                                        type="submit"
                                                        variant="destructive"
                                                        disabled={busy}
                                                    >
                                                        Usuń dane
                                                    </Button>
                                                </form>
                                            </AlertDialogFooter>
                                        </AlertDialogContent>
                                    </AlertDialog>
                                </div>
                            </li>
                        );
                    })}
                </ul>
            )}
        </div>
    );
};
