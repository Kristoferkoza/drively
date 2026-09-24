'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { BadgeCheck, Check, Printer, X } from 'lucide-react';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { DetailItem, DetailList } from '@/components/detail-list';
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

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { issueStudentCompletionCertificate } from '../lib/actions';
import type { CompletionCertificateState } from '../lib/schemas/completion-certificate';

const INITIAL_STATE: FormState = { success: false };

// The panel names the state of the conditions but is not the gate: the refusal
// happens in the backend and leaves a record.
export const StudentCompletionCertificateCard = ({
    state,
    schoolSlug,
    courseUuid,
}: {
    state: CompletionCertificateState | null;
    schoolSlug: string;
    courseUuid: string;
}) => {
    const router = useRouter();
    const [state_, formAction, pending] = useActionState(
        issueStudentCompletionCertificate,
        INITIAL_STATE,
    );

    useFormStateToast(state_, {
        onSuccess: () => {
            router.refresh();
        },
    });

    if (!state) {
        return (
            <DetailSectionCard
                header={
                    <DetailSectionTitle>
                        Zaświadczenie o ukończeniu szkolenia
                    </DetailSectionTitle>
                }
            >
                <EmptyState
                    icon={BadgeCheck}
                    title="Brak danych o przesłankach"
                    description="Stan zaświadczenia policzymy, gdy kurs będzie miał zapisane godziny i egzamin wewnętrzny."
                    variant="inline"
                />
            </DetailSectionCard>
        );
    }

    const { certificate, requirements, snapshot, eligible, canIssue } = state;

    return (
        <DetailSectionCard
            loose
            header={
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                        <DetailSectionTitle>
                            Zaświadczenie o ukończeniu szkolenia
                        </DetailSectionTitle>
                        <p className="text-muted-foreground text-xs">
                            Art. 27 ust. 4-5 ustawy o kierujących pojazdami
                        </p>
                    </div>
                    {certificate ? (
                        <Badge variant="success">Wydane</Badge>
                    ) : (
                        <Badge variant={eligible ? 'secondary' : 'warning'}>
                            {eligible
                                ? 'Gotowe do wydania'
                                : 'Przesłanki niespełnione'}
                        </Badge>
                    )}
                </div>
            }
        >
            {certificate ? (
                <DetailList columns={3}>
                    <DetailItem label="Numer" valueClassName="font-bold">
                        {certificate.number}
                    </DetailItem>
                    <DetailItem label="Data wydania">
                        <DateTime date={certificate.issuedAt} format="date" />
                    </DetailItem>
                    <DetailItem label="Wydał">
                        {certificate.issuedByName || 'Kierownik szkoły'}
                    </DetailItem>
                    <div className="sm:col-span-3">
                        <Button
                            asChild
                            variant="outline"
                            size="sm"
                            icon={Printer}
                        >
                            <Link
                                href={schoolRoutes.studentCompletionCertificate.format(
                                    { schoolSlug, courseUuid },
                                )}
                            >
                                Otwórz wydruk zaświadczenia
                            </Link>
                        </Button>
                    </div>
                </DetailList>
            ) : (
                <ul className="space-y-2 text-sm">
                    {requirements.map((requirement) => (
                        <li
                            key={requirement.key}
                            className="flex items-start gap-2"
                        >
                            {requirement.met ? (
                                <Check
                                    className="text-success-text mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            ) : (
                                <X
                                    className="text-danger-text mt-0.5 size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            )}
                            <span>
                                {requirement.label}
                                <span className="sr-only">
                                    {requirement.met
                                        ? ', spełnione'
                                        : ', niespełnione'}
                                </span>
                            </span>
                        </li>
                    ))}
                </ul>
            )}

            <p className="text-muted-foreground text-xs">
                Teoria: {snapshot.theoryDone} z {snapshot.theoryRequired} godzin
                ({snapshot.theoryAttendancePercent}%). Praktyka:{' '}
                {snapshot.practiceDone} z {snapshot.practiceRequired} godzin.
            </p>

            {snapshot.theoryExemptStateExam && (
                <p className="text-muted-foreground text-xs">
                    Kursant ma zdaną teoretyczną część egzaminu państwowego,
                    więc frekwencja na teorii i teoretyczny egzamin wewnętrzny
                    nie są wymagane (art. 23a ustawy o kierujących pojazdami).
                </p>
            )}

            <Link
                href={schoolRoutes.studentTheorySchedule.format({
                    schoolSlug,
                    courseUuid,
                })}
                // `text-xs` puts the line box at 18 px, so on a phone this one
                // needs the height spelled out like the header links do.
                className="focus-visible:focus-ring text-primary-text inline-flex items-center rounded-md text-xs font-bold max-sm:min-h-11"
            >
                Harmonogram zajęć teoretycznych kursu
            </Link>

            {!certificate &&
                (canIssue ? (
                    <>
                        {/* The form stays outside the dialog so `useActionState`
                            survives the close, and the id carries the course
                            because a shared name would point the confirm button
                            at the first form on the page. */}
                        <form
                            id={`issue-completion-certificate-${courseUuid}`}
                            action={formAction}
                        >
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
                        </form>
                        <AlertDialog>
                            <AlertDialogTrigger asChild>
                                <Button
                                    type="button"
                                    size="sm"
                                    icon={BadgeCheck}
                                    loading={pending}
                                >
                                    Wydaj zaświadczenie
                                </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                                <AlertDialogHeader>
                                    <AlertDialogTitle>
                                        Wydać zaświadczenie o ukończeniu?
                                    </AlertDialogTitle>
                                    <AlertDialogDescription>
                                        Zaświadczenie dostanie numer i datę
                                        wydania, a kurs zostanie nim
                                        udokumentowany. Wydanego zaświadczenia
                                        nie da się cofnąć w panelu.
                                    </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                    <AlertDialogCancel>
                                        Anuluj
                                    </AlertDialogCancel>
                                    <AlertDialogAction
                                        type="submit"
                                        form={`issue-completion-certificate-${courseUuid}`}
                                    >
                                        Wydaj zaświadczenie
                                    </AlertDialogAction>
                                </AlertDialogFooter>
                            </AlertDialogContent>
                        </AlertDialog>
                    </>
                ) : (
                    <p className="text-muted-foreground text-xs">
                        Zaświadczenie wydaje kierownik szkoły.
                    </p>
                ))}
        </DetailSectionCard>
    );
};
