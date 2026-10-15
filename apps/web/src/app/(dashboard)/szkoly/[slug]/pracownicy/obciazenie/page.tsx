import { CalendarOff, Users } from 'lucide-react';
import type { SearchParams } from 'nuqs/server';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import {
    StaticTable,
    StaticTableSortSelect,
    getSortOptions,
} from '@/components/static-table';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { firstSearchParam } from '@/utils/first-search-param';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StaffAreaShell } from '../components/StaffAreaShell';
import { getStaffWorkload } from '../lib/api';
import { WorkloadWeekNav } from './components/WorkloadWeekNav';
import {
    STAFF_WORKLOAD_DEFAULT_SORT,
    staffWorkloadColumns,
} from './components/columns';
import { formatWeekRangeLabel } from './lib/week';

export const metadata = privatePageMetadata(
    'Obciążenie instruktorów',
    'Sprawdź dostępność, zaplanowane godziny i kolejkę kursantów instruktorów w wybranym tygodniu.',
);

const StaffWorkloadPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['staff:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;

    const workload = await getStaffWorkload(slug, {
        weekStart: firstSearchParam(resolvedSearchParams.weekStart),
        sortBy: firstSearchParam(resolvedSearchParams.sortowanie),
    });
    const weekRangeLabel = formatWeekRangeLabel(
        workload.weekStart,
        workload.weekEnd,
    );
    // No rows never means "a quiet week": the backend builds one row per
    // instructor, so an empty table is a school without instructors. A quiet
    // week comes back as rows of zeros, which is a different thing to say.
    const hasAnyHours = workload.items.some(
        (row) => row.availableHours > 0 || row.scheduledHours > 0,
    );

    return (
        <StaffAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <p className="text-muted-foreground max-w-2xl text-sm">
                        Dostępność to suma godzin z grafiku instruktora w
                        wybranym tygodniu, zaplanowane to suma czasu
                        zaplanowanych jazd, a wolne godziny to różnica między
                        nimi. Kolejka to liczba przypisanych kursantów
                        oczekujących na jazdy.
                    </p>

                    <WorkloadWeekNav
                        weekStart={workload.weekStart}
                        weekRangeLabel={weekRangeLabel}
                    />

                    {workload.items.length > 1 && (
                        <StaticTableSortSelect
                            options={getSortOptions(staffWorkloadColumns)}
                            sort={{ defaultValue: STAFF_WORKLOAD_DEFAULT_SORT }}
                            className="md:hidden"
                        />
                    )}
                </div>

                {workload.items.length === 0 ? (
                    <EmptyState
                        icon={Users}
                        title="Brak instruktorów do pokazania"
                        description="Obciążenie liczy pracowników z uprawnieniem do prowadzenia jazd. Dodaj instruktora albo nadaj to uprawnienie komuś z zespołu, a tydzień wypełni się sam."
                        action={
                            <EmptyStateAction
                                href={schoolRoutes.staff.format({
                                    schoolSlug: slug,
                                })}
                            >
                                Przejdź do pracowników
                            </EmptyStateAction>
                        }
                    />
                ) : (
                    <>
                        {!hasAnyHours && (
                            <EmptyState
                                variant="compact"
                                titleAs="h3"
                                icon={CalendarOff}
                                title="Brak godzin w tym tygodniu"
                                description="Instruktorzy są, ale w tym tygodniu nikt nie ma ani dostępności, ani zaplanowanych jazd. Zajrzyj do innego tygodnia albo uzupełnij grafiki."
                                action={
                                    <EmptyStateAction
                                        variant="outline"
                                        href={schoolRoutes.staffWorkload.format(
                                            { schoolSlug: slug },
                                        )}
                                    >
                                        Pokaż bieżący tydzień
                                    </EmptyStateAction>
                                }
                            />
                        )}

                        <StaticTable
                            data={workload.items}
                            columns={staffWorkloadColumns}
                            getRowKey={(row) => row.uuid}
                            sort={{ defaultValue: STAFF_WORKLOAD_DEFAULT_SORT }}
                        />
                    </>
                )}
            </div>
        </StaffAreaShell>
    );
};

export default StaffWorkloadPage;
