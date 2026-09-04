'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { BadgeCheck, Check, Printer, X } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/formState';

import { issueStudentCompletionCertificate } from '../lib/actions';
import type { CompletionCertificateState } from '../lib/completionCertificateSchemas';

const INITIAL_STATE: FormState = { success: false };

/**
 * Certificate of completed training (L26-DOC-07).
 *
 * Art. 27 ust. 4-5 of the driver licensing act: the certificate goes only to
 * someone who attended at least 80% of the theory classes, completed the
 * practical training in full and passed the internal exam; the school manager
 * signs it. The panel names the state of those conditions but is not the gate,
 * the refusal happens in the backend and leaves a record.
 */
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
            <div className="bg-card space-y-3 rounded-lg border p-4">
                <h2 className="font-heading text-sm font-bold">
                    Zaświadczenie o ukończeniu szkolenia
                </h2>
                <EmptyState
                    icon={BadgeCheck}
                    title="Brak danych o przesłankach"
                    description="Stan zaświadczenia policzymy, gdy kurs będzie miał zapisane godziny i egzamin wewnętrzny."
                    variant="inline"
                />
            </div>
        );
    }

    const { certificate, requirements, snapshot, eligible, canIssue } = state;

    return (
        <div className="bg-card space-y-4 rounded-lg border p-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="space-y-1">
                    <h2 className="font-heading text-sm font-bold">
                        Zaświadczenie o ukończeniu szkolenia
                    </h2>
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

            {certificate ? (
                <dl className="grid gap-2 text-sm sm:grid-cols-3">
                    <div>
                        <dt className="text-muted-foreground text-xs">Numer</dt>
                        <dd className="font-bold">{certificate.number}</dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground text-xs">
                            Data wydania
                        </dt>
                        <dd>
                            <DateTime
                                date={certificate.issuedAt}
                                format="date"
                            />
                        </dd>
                    </div>
                    <div>
                        <dt className="text-muted-foreground text-xs">Wydał</dt>
                        <dd>
                            {certificate.issuedByName || 'Kierownik szkoły'}
                        </dd>
                    </div>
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
                </dl>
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
                    <form action={formAction}>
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
                        <Button
                            type="submit"
                            size="sm"
                            icon={BadgeCheck}
                            loading={pending}
                        >
                            Wydaj zaświadczenie
                        </Button>
                    </form>
                ) : (
                    <p className="text-muted-foreground text-xs">
                        Zaświadczenie wydaje kierownik szkoły.
                    </p>
                ))}
        </div>
    );
};
