import Link from 'next/link';
import { notFound } from 'next/navigation';

import { ArrowLeft } from 'lucide-react';

import { Heading } from '@/components/Heading';
import { StaticTable, createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

import { formatDate } from '@/lib/formatters/date';
import type { DrivingLesson } from '@/lib/lesson/schemas';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import {
    getVehicleStatusLabel,
    getVehicleStatusVariant,
} from '@/lib/status/vehicles';
import { DATA_SCOPE_LABELS, toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../../lib/access';
import { getSchoolLessons } from '../../../lib/api';
import { getSchoolVehicles } from '../../../pojazdy/lib/api';
import type { SchoolVehicle } from '../../../pojazdy/lib/schemas';
import { getSchoolStaff } from '../../../pracownicy/lib/api';
import type { StaffMember } from '../../../pracownicy/lib/schemas';
import { SchoolAreaForbidden } from '../../../shared/components/SchoolAreaForbidden';
import { SchoolProfileAreaShell } from '../../components/SchoolProfileAreaShell';
import { getSchoolBranch } from '../../lib/branches/api';
import { BranchResourceSection } from './components/BranchResourceSection';

export const metadata = privatePageMetadata(
    'Oddział szkoły',
    'Zespół, flota i lekcje przypisane do jednego oddziału.',
);

/** A branch screen answers what is here; the module lists stay the place for everything. */
const RESOURCE_LIMIT = 25;

const staffColumns = [
    createColumn<StaffMember, string>({
        accessorKey: 'fullName',
        header: 'Osoba',
        width: 'full',
    }),
    createColumn<StaffMember>({
        header: 'Zakres danych',
        cell: (row) => DATA_SCOPE_LABELS[row.dataScope],
    }),
    createColumn<StaffMember>({
        header: 'Status',
        width: 'fit',
        cell: (member) =>
            member.isActive ? (
                <Badge variant="success">Aktywny</Badge>
            ) : (
                <Badge variant="secondary">Nieaktywny</Badge>
            ),
    }),
];

const vehicleColumns = [
    createColumn<SchoolVehicle, string>({
        accessorFn: (vehicle) => `${vehicle.brand} ${vehicle.model}`,
        header: 'Pojazd',
        width: 'full',
    }),
    createColumn<SchoolVehicle, string>({
        accessorKey: 'registrationNumber',
        header: 'Rejestracja',
        cell: (_vehicle, value) => (
            <span className="whitespace-nowrap">{value || '-'}</span>
        ),
    }),
    createColumn<SchoolVehicle, string>({
        accessorKey: 'licenseCategory',
        header: 'Kategoria',
        width: 'fit',
    }),
    createColumn<SchoolVehicle>({
        header: 'Status',
        width: 'fit',
        cell: (vehicle) => (
            <Badge variant={getVehicleStatusVariant(vehicle.status)}>
                {getVehicleStatusLabel(vehicle.status)}
            </Badge>
        ),
    }),
];

/** The API sends `HH:mm:ss`; a schedule is read in hours and minutes. */
const toHourMinute = (time: string) => time.slice(0, 5);

const lessonColumns = [
    createColumn<DrivingLesson, string>({
        accessorFn: (lesson) =>
            `${formatDate(lesson.date)}, ${toHourMinute(lesson.startTime)}-${toHourMinute(lesson.endTime)}`,
        header: 'Termin',
        cell: (_lesson, value) => (
            <span className="whitespace-nowrap tabular-nums">{value}</span>
        ),
    }),
    createColumn<DrivingLesson, string>({
        accessorKey: 'studentName',
        header: 'Kursant',
        width: 'full',
    }),
    createColumn<DrivingLesson, string>({
        accessorKey: 'instructorName',
        header: 'Instruktor',
        // A name broken between its two halves costs a second look for nothing;
        // the student column takes the spare width instead.
        cell: (_lesson, value) => (
            <span className="whitespace-nowrap">{value}</span>
        ),
    }),
];

const formatBranchAddress = (branch: {
    street: string;
    postalCode: string;
    city: string;
}) =>
    [branch.street, [branch.postalCode, branch.city].filter(Boolean).join(' ')]
        .filter(Boolean)
        .join(', ');

const SchoolBranchPage = async ({
    params,
}: {
    params: Promise<{ slug: string; branchUuid: string }>;
}) => {
    const { slug, branchUuid } = await params;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['settings:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const branch = await getSchoolBranch(slug, branchUuid);

    if (!branch) notFound();

    // Each block is fetched only when the viewer's role covers it: asking for a
    // list they may not read would buy a 403 to render as nothing, and nothing
    // is exactly the wrong answer here (BranchResourceSection).
    const [staff, vehicles, lessons] = await Promise.all([
        access.canViewStaff
            ? getSchoolStaff(slug, {
                  branch: branch.uuid,
                  limit: RESOURCE_LIMIT,
                  offset: 0,
              })
            : null,
        access.canViewVehicles
            ? getSchoolVehicles(slug, { branch: branch.uuid })
            : null,
        access.canViewLessons
            ? // "Upcoming" means the same thing here as on the lessons tab:
              // Scheduled and not over yet. A cancelled or expired lesson still
              // lies in the future by date, and listing it under this heading
              // would read as a plan the branch does not have.
              getSchoolLessons(slug, {
                  branch: branch.uuid,
                  status: 'SCHEDULED',
                  scope: 'upcoming',
                  limit: RESOURCE_LIMIT,
              })
            : null,
    ]);

    return (
        <SchoolProfileAreaShell
            schoolSlug={slug}
            policy={toSchoolPolicy(access.schoolDetails)}
        >
            <div className="space-y-6">
                <div className="space-y-3">
                    <Button variant="ghost" size="sm" asChild icon={ArrowLeft}>
                        <Link
                            href={schoolRoutes.schoolBranches.format({
                                schoolSlug: slug,
                            })}
                        >
                            Wróć do oddziałów
                        </Link>
                    </Button>

                    <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                            <Heading level={2}>{branch.name}</Heading>
                            {branch.isDefault && (
                                <Badge variant="secondary">Główny</Badge>
                            )}
                            {!branch.isActive && (
                                <Badge variant="secondary">Wyłączony</Badge>
                            )}
                        </div>
                        <p className="text-muted-foreground text-sm">
                            {formatBranchAddress(branch) || 'Brak adresu'}
                        </p>
                    </div>
                </div>

                <BranchResourceSection
                    label="Zespół"
                    canView={access.canViewStaff}
                    denied="staff:view"
                    hint="Osoby przypisane wyłącznie do tego oddziału. Kto pracuje w całej szkole, nie jest tu liczony."
                >
                    <StaticTable
                        caption={`Zespół oddziału ${branch.name}`}
                        data={staff?.items ?? []}
                        columns={staffColumns}
                        getRowKey={(member) => member.uuid}
                        emptyMessage="Nikt nie jest przypisany wyłącznie do tego oddziału."
                    />
                </BranchResourceSection>

                <BranchResourceSection
                    label="Flota"
                    canView={access.canViewVehicles}
                    denied="vehicles:view"
                    hint="Pojazdy, których domem jest ten oddział."
                >
                    <StaticTable
                        caption={`Flota oddziału ${branch.name}`}
                        data={vehicles ?? []}
                        columns={vehicleColumns}
                        getRowKey={(vehicle) => vehicle.uuid}
                        emptyMessage="Ten oddział nie ma jeszcze przypisanych pojazdów."
                    />
                </BranchResourceSection>

                <BranchResourceSection
                    label="Nadchodzące lekcje"
                    canView={access.canViewLessons}
                    denied="lessons:view"
                    hint={`Najbliższe jazdy zaplanowane w tym oddziale (do ${RESOURCE_LIMIT}).`}
                >
                    <StaticTable
                        caption={`Nadchodzące lekcje oddziału ${branch.name}`}
                        data={lessons?.items ?? []}
                        columns={lessonColumns}
                        getRowKey={(lesson) => lesson.uuid}
                        emptyMessage="Brak zaplanowanych jazd w tym oddziale."
                    />
                </BranchResourceSection>
            </div>
        </SchoolProfileAreaShell>
    );
};

export default SchoolBranchPage;
