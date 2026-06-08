import Link from 'next/link';

import { BookmarkCheck, CheckCircle2, ClipboardList, Plus } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Button } from '@/components/ui/button';

import { driverZoneRoutes } from '@/lib/routes';

import { getDriverZonePostFilterOptions, getDriverZonePosts } from '../lib/api';
import type { DriverZonePostKind } from '../lib/schemas';
import { loadDriverZoneSearchParams } from '../lib/searchParams';
import { getDriverZoneSectionByKind } from '../lib/utils';
import { DriverZoneFilters } from './DriverZoneFilters';
import { DriverZoneModerationInfo } from './DriverZoneModerationInfo';
import { DriverZonePagination } from './DriverZonePagination';
import { DriverZoneSection } from './DriverZoneSection';

interface DriverZoneKindPageProps {
    kind: DriverZonePostKind;
    searchParams: Promise<SearchParams>;
}

interface DriverZoneSubmissionAction {
    href: string;
    label: string;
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

export const DriverZoneKindPage = async ({
    kind,
    searchParams,
}: DriverZoneKindPageProps) => {
    const section = getDriverZoneSectionByKind(kind);
    const {
        szukaj,
        kategoria,
        aktualnoscTresci,
        tag,
        miasto,
        typMaterialu,
        tematNauki,
        etapKursu,
        typCeny,
        poziomMaterialu,
        czasMaterialu,
        zakres,
        poziomWplywu,
        alerty,
        statusFirmy,
        typPracy,
        typUmowy,
        trybPracy,
        doswiadczenie,
        wynagrodzenie,
        sortowanie,
        limit,
        offset,
    } = await loadDriverZoneSearchParams(searchParams);
    const hasActiveFilters = Boolean(
        szukaj ||
        kategoria ||
        aktualnoscTresci ||
        tag ||
        miasto ||
        typMaterialu ||
        tematNauki ||
        etapKursu ||
        typCeny ||
        poziomMaterialu ||
        czasMaterialu ||
        zakres ||
        poziomWplywu ||
        alerty ||
        statusFirmy ||
        typPracy ||
        typUmowy ||
        trybPracy ||
        doswiadczenie ||
        wynagrodzenie ||
        sortowanie !== 'NEWEST',
    );
    const submissionAction = getDriverZoneSubmissionAction(kind);
    const [posts, filterOptions] = await Promise.all([
        getDriverZonePosts({
            kind: section.kind,
            search: szukaj,
            licenseCategory: kategoria,
            contentFreshnessStatus: aktualnoscTresci,
            tag,
            city: miasto,
            materialType: typMaterialu,
            learningCategory: tematNauki,
            courseStage: etapKursu,
            priceType: typCeny,
            materialDifficultyLevel: poziomMaterialu,
            materialDurationRange: czasMaterialu,
            legalScope: zakres,
            legalImpactLevel: poziomWplywu,
            legalAlertOnly: alerty === 'true',
            employerVerificationStatus: statusFirmy,
            jobOfferType: typPracy,
            jobContractType: typUmowy,
            jobWorkMode: trybPracy,
            jobExperienceLevel: doswiadczenie,
            jobSalaryRange: wynagrodzenie,
            sort: sortowanie,
            limit,
            offset,
        }),
        getDriverZonePostFilterOptions(section.kind),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={section.icon}
                title={section.title}
                description={section.detailsDescription}
                iconColor={section.color}
                backLinkHref={driverZoneRoutes.hub.format()}
                backLinkText="Wróć do Strefy kierowcy"
            >
                <div className="flex flex-wrap gap-2">
                    {kind === 'EDUCATIONAL_MATERIAL' && (
                        <>
                            <Button asChild size="sm" variant="outline">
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
                            <Button asChild size="sm" variant="outline">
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
                        <Button asChild size="sm" variant="outline">
                            <Link
                                href={driverZoneRoutes.savedJobOffers.format()}
                            >
                                <BookmarkCheck
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                                Zapisane oferty
                            </Link>
                        </Button>
                    )}

                    {submissionAction && (
                        <>
                            <Button asChild size="sm" variant="outline">
                                <Link
                                    href={driverZoneRoutes.mySubmissions.format()}
                                >
                                    <ClipboardList
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                    Moje zgłoszenia
                                </Link>
                            </Button>
                            <Button asChild size="sm">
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
            </DashboardHeader>

            <DriverZoneModerationInfo />

            <DriverZoneFilters kind={kind} filterOptions={filterOptions} />

            <DriverZoneSection
                section={section}
                posts={posts.items}
                showHeader={false}
                emptyTitle={
                    hasActiveFilters
                        ? 'Brak wpisów pasujących do filtrów'
                        : section.emptyTitle
                }
                emptyDescription={
                    hasActiveFilters
                        ? 'Zmień kryteria wyszukiwania albo wyczyść filtry, żeby zobaczyć więcej wpisów.'
                        : section.emptyDescription
                }
            />

            <DriverZonePagination totalItems={posts.totalCount} />
        </div>
    );
};
