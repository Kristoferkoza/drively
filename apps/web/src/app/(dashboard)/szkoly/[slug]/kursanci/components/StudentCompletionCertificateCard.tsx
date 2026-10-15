'use client';

import { useActionState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';

import { BadgeCheck, Check, Printer, X } from 'lucide-react';

import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { EmptyState } from '@/components/EmptyState';
import { DetailItem, DetailList } from '@/components/detail-list';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { formatTheoryAndFirstAidHours } from '@/lib/course-first-aid-hours';
import { formatNumber, formatPercent } from '@/lib/formatters/number';
import { schoolRoutes } from '@/lib/routes';
import type { FormState } from '@/types/form-state';

import { issueStudentCompletionCertificate } from '../lib/actions/course';
import {
    getUnmetRequirementLabels,
    type CompletionCertificateState,
} from '../lib/schemas/completion-certificate';
import { UnmetRequirementsNote } from './UnmetRequirementsNote';

const INITIAL_STATE: FormState = { success: false };

// The panel names the state of the conditions but is not the gate: the backend
// refuses an attempt on unmet conditions and leaves a record.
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
    const blockersId = `completion-certificate-blockers-${courseUuid}`;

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
                        <Badge variant={eligible ? 'default' : 'warning'}>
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
                Zrealizowano:{' '}
                {formatTheoryAndFirstAidHours(
                    {
                        done: snapshot.theoryDone,
                        required: snapshot.theoryRequired,
                    },
                    {
                        done: snapshot.firstAidDone,
                        required: snapshot.firstAidRequired,
                    },
                )}{' '}
                (obecność na teorii{' '}
                {formatPercent(snapshot.theoryAttendancePercent)}
                {snapshot.theorySourceLabel &&
                    `, ${snapshot.theorySourceLabel}`}
                ). Praktyka: {formatNumber(snapshot.practiceDone)} z{' '}
                {formatNumber(snapshot.practiceRequired)} godzin.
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
                (!canIssue ? (
                    <p className="text-muted-foreground text-xs">
                        Zaświadczenie wydaje kierownik szkoły.
                    </p>
                ) : eligible ? (
                    <>
                        {/* Outside the dialog so `useActionState` survives the close; the id carries the course
                            so the confirm button submits this form, not the first one on the page. */}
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
                        <ConfirmDialog
                            trigger={
                                <Button
                                    type="button"
                                    size="sm"
                                    icon={BadgeCheck}
                                    loading={pending}
                                >
                                    Wydaj zaświadczenie
                                </Button>
                            }
                            title="Wydać zaświadczenie o ukończeniu?"
                            description="Zaświadczenie dostanie numer i datę wydania, a kurs zostanie nim udokumentowany. Wydanego zaświadczenia nie da się cofnąć w panelu."
                            confirmLabel="Wydaj zaświadczenie"
                            form={`issue-completion-certificate-${courseUuid}`}
                        />
                    </>
                ) : (
                    <div className="space-y-3">
                        <Button
                            type="button"
                            size="sm"
                            icon={BadgeCheck}
                            disabled
                            aria-describedby={blockersId}
                        >
                            Wydaj zaświadczenie
                        </Button>
                        <UnmetRequirementsNote
                            id={blockersId}
                            title="Wydanie zaświadczenia wymaga jeszcze:"
                            labels={getUnmetRequirementLabels(requirements)}
                        />
                    </div>
                ))}
        </DetailSectionCard>
    );
};
