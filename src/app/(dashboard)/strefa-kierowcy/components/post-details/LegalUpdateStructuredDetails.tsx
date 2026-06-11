import {
    AlertTriangle,
    BadgeCheck,
    CalendarClock,
    FileCheck2,
    Globe2,
} from 'lucide-react';

import { formatDate } from '@/lib/formatters/date';

import type { DriverZonePost } from '../../lib/schemas';
import { DriverZoneDetailInfoItem } from './DriverZoneDetailInfoItem';

interface LegalUpdateStructuredDetailsProps {
    post: DriverZonePost;
}

export const LegalUpdateStructuredDetails = ({
    post,
}: LegalUpdateStructuredDetailsProps) => {
    if (post.kind !== 'LEGAL_UPDATE') return null;

    const impactSummaries = [
        { label: 'Dla kursanta', value: post.summaryForLearners },
        { label: 'Dla szkoły', value: post.summaryForSchools },
        { label: 'Dla instruktora', value: post.summaryForInstructors },
        {
            label: 'Dla kierowcy zawodowego',
            value: post.summaryForProfessionalDrivers,
        },
    ].filter((item) => item.value);
    const checkedBy = [post.checkedByName, post.checkedByRole]
        .filter(Boolean)
        .join(' · ');
    const hasLegalMeta = Boolean(
        post.legalScopeLabel ||
            post.legalImpactLevelLabel ||
            post.effectiveFrom ||
            post.lastVerifiedAt ||
            checkedBy,
    );

    return (
        <div className="space-y-4">
            {post.isLegalAlert && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <div className="flex items-start gap-2">
                        <AlertTriangle
                            className="mt-0.5 size-4 shrink-0"
                            aria-hidden="true"
                        />
                        <div className="space-y-1">
                            <h2 className="text-base font-bold">
                                {post.legalAlertTitle || 'Ważny alert prawny'}
                            </h2>
                            {post.legalAlertSummary && (
                                <p className="text-muted-foreground text-sm leading-6">
                                    {post.legalAlertSummary}
                                </p>
                            )}
                            {post.legalAlertExpiresAt && (
                                <p className="text-muted-foreground text-sm">
                                    Alert widoczny do{' '}
                                    {formatDate(post.legalAlertExpiresAt)}
                                </p>
                            )}
                        </div>
                    </div>
                </div>
            )}

            {hasLegalMeta && (
                <div className="bg-muted/40 space-y-3 rounded-lg border p-4">
                    <h2 className="text-base font-bold">
                        Standard aktualności
                    </h2>
                    <div className="text-muted-foreground grid gap-3 text-sm md:grid-cols-2">
                        {post.legalScopeLabel && (
                            <DriverZoneDetailInfoItem icon={Globe2}>
                                Zakres: {post.legalScopeLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.legalImpactLevelLabel && (
                            <DriverZoneDetailInfoItem icon={AlertTriangle}>
                                Wpływ: {post.legalImpactLevelLabel}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.effectiveFrom && (
                            <DriverZoneDetailInfoItem icon={CalendarClock}>
                                Obowiązuje od {formatDate(post.effectiveFrom)}
                            </DriverZoneDetailInfoItem>
                        )}

                        {post.lastVerifiedAt && (
                            <DriverZoneDetailInfoItem icon={FileCheck2}>
                                Zweryfikowano {formatDate(post.lastVerifiedAt)}
                            </DriverZoneDetailInfoItem>
                        )}

                        {checkedBy && (
                            <DriverZoneDetailInfoItem
                                icon={BadgeCheck}
                                className="md:col-span-2"
                            >
                                Sprawdzone przez: {checkedBy}
                            </DriverZoneDetailInfoItem>
                        )}
                    </div>
                </div>
            )}

            {impactSummaries.length > 0 && (
                <div className="grid gap-4 md:grid-cols-2">
                    {impactSummaries.map((item) => (
                        <div
                            key={item.label}
                            className="bg-muted/40 space-y-2 rounded-lg border p-4"
                        >
                            <h2 className="text-base font-bold">
                                {item.label}
                            </h2>
                            <p className="text-muted-foreground text-sm leading-6">
                                {item.value}
                            </p>
                        </div>
                    ))}
                </div>
            )}

            <div className="bg-muted/40 rounded-lg border p-4 text-sm leading-6">
                <p className="font-bold">Informacja prawna</p>
                <p className="text-muted-foreground mt-2">
                    Ta aktualność ma charakter informacyjny. Przy decyzjach
                    formalnych sprawdź źródło urzędowe i datę obowiązywania
                    komunikatu.
                </p>
            </div>
        </div>
    );
};
