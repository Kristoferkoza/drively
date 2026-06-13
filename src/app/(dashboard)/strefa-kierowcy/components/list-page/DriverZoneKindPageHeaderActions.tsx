import Link from 'next/link';

import {
    BellRing,
    BookmarkCheck,
    CheckCircle2,
    ClipboardList,
    Plus,
} from 'lucide-react';

import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import type { DriverZonePostKind } from '../../lib/schemas';

interface DriverZoneSubmissionAction {
    href: string;
    label: string;
}

interface DriverZoneKindPageHeaderActionsProps {
    kind: DriverZonePostKind;
}

const getDriverZoneSubmissionAction = (
    kind: DriverZonePostKind,
): DriverZoneSubmissionAction | null => {
    switch (kind) {
        case 'EDUCATIONAL_MATERIAL':
            return {
                href: driverZoneRoutes.educationalMaterialSubmission.format(),
                label: 'Zgłoś materiał',
            };
        case 'JOB_OFFER':
            return {
                href: driverZoneRoutes.jobOfferSubmission.format(),
                label: 'Zgłoś ofertę',
            };
        case 'LEGAL_UPDATE':
            return null;
        default: {
            const _exhaustive: never = kind;
            return _exhaustive;
        }
    }
};

export const DriverZoneKindPageHeaderActions = ({
    kind,
}: DriverZoneKindPageHeaderActionsProps) => {
    const submissionAction = getDriverZoneSubmissionAction(kind);

    return (
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {kind === 'EDUCATIONAL_MATERIAL' && (
                <>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link
                            href={driverZoneRoutes.savedEducationalMaterials.format()}
                        >
                            <BookmarkCheck
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Moja lista
                        </Link>
                    </Button>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link
                            href={driverZoneRoutes.completedEducationalMaterials.format()}
                        >
                            <CheckCircle2
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Przerobione
                        </Link>
                    </Button>
                </>
            )}

            {kind === 'JOB_OFFER' && (
                <>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link href={driverZoneRoutes.savedJobOffers.format()}>
                            <BookmarkCheck
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Zapisane oferty
                        </Link>
                    </Button>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link href={driverZoneRoutes.jobAlerts.format()}>
                            <BellRing
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Alerty ofert
                        </Link>
                    </Button>
                </>
            )}

            {kind === 'LEGAL_UPDATE' && (
                <Button
                    asChild
                    size="sm"
                    variant="outline"
                    className="w-full sm:w-auto"
                >
                    <Link
                        href={driverZoneRoutes.legalUpdateSubscriptions.format()}
                    >
                        <BellRing
                            className="size-4 shrink-0"
                            aria-hidden="true"
                        />
                        Powiadomienia
                    </Link>
                </Button>
            )}

            {submissionAction && (
                <>
                    <Button
                        asChild
                        size="sm"
                        variant="outline"
                        className="w-full sm:w-auto"
                    >
                        <Link href={driverZoneRoutes.mySubmissions.format()}>
                            <ClipboardList
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            Moje zgłoszenia
                        </Link>
                    </Button>
                    <Button asChild size="sm" className="w-full sm:w-auto">
                        <Link href={submissionAction.href}>
                            <Plus
                                className="size-4 shrink-0"
                                aria-hidden="true"
                            />
                            {submissionAction.label}
                        </Link>
                    </Button>
                </>
            )}
        </div>
    );
};
