import Link from 'next/link';

import {
    DetailSectionCard,
    DetailSectionTitle,
} from '@/components/DetailSectionCard';
import { DetailItem, DetailList } from '@/components/detail-list';
import { DateTime } from '@/components/time/DateTime';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { schoolRoutes } from '@/lib/routes';

import type { CompletionCertificateState } from '../lib/schemas/completion-certificate';
import type { CompletionPackage } from '../lib/schemas/completion-package';
import {
    getClosureReasonLabel,
    type CourseClosureState,
} from '../lib/schemas/course-closure';

// A closed course is read for what it left behind: when it ended, whether the
// certificate went out and whether the PKK profile went back to the starostwo.
export const StudentClosedCourseCard = ({
    closure,
    certificate,
    completionPackage,
    schoolSlug,
    courseUuid,
}: {
    closure: CourseClosureState | null;
    certificate: CompletionCertificateState | null;
    completionPackage: CompletionPackage | null;
    schoolSlug: string;
    courseUuid: string;
}) => {
    if (!closure?.closedAt) return null;

    const issued = certificate?.certificate ?? null;
    const pkkReturn = completionPackage?.documents.find(
        (document) => document.key === 'pkkReturn',
    );

    return (
        <DetailSectionCard
            header={
                <div className="flex flex-wrap items-start justify-between gap-2">
                    <DetailSectionTitle>Kurs zamknięty</DetailSectionTitle>
                    <Badge variant="secondary">
                        {getClosureReasonLabel(closure)}
                    </Badge>
                </div>
            }
        >
            <DetailList columns={3}>
                <DetailItem label="Data zamknięcia">
                    <DateTime date={closure.closedAt} format="date" />
                </DetailItem>
                {certificate && (
                    <DetailItem label="Zaświadczenie o ukończeniu">
                        {issued ? (
                            <>
                                nr {issued.number} z{' '}
                                <DateTime
                                    date={issued.issuedAt}
                                    format="date"
                                />
                            </>
                        ) : (
                            'niewydane'
                        )}
                    </DetailItem>
                )}
                {pkkReturn && (
                    <DetailItem label="Zwrot profilu PKK do starostwa">
                        {pkkReturn.available
                            ? 'zwrócony'
                            : 'jeszcze nie zwrócony'}
                    </DetailItem>
                )}
            </DetailList>
            <div>
                <Button asChild size="sm" variant="outline">
                    <Link
                        href={schoolRoutes.studentTab.format({
                            schoolSlug,
                            courseUuid,
                            tab: 'formalnosci',
                        })}
                    >
                        Przejdź do formalności
                    </Link>
                </Button>
            </div>
        </DetailSectionCard>
    );
};
