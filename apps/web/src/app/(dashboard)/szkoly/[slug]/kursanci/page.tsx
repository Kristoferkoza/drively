import Link from 'next/link';

import type { SearchParams } from 'nuqs/server';

import { Button } from '@/components/ui/button';

import { getLicenseCategories } from '@/lib/category/api';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { safeGet } from '@/utils/safe-get';

import { getSchoolCourseOffers } from '../finanse/cennik/lib/api';
import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { StudentEnrollmentDialog } from './components/StudentEnrollmentDialog';
import { StudentsAreaShell } from './components/StudentsAreaShell';
import { StudentsList } from './components/StudentsList';
import { StudentsSummaryCards } from './components/StudentsSummaryCards';
import { getSchoolStudents } from './lib/api/students';
import { toReceivablesBucket } from './lib/constants';
import {
    STUDENT_SHEET_FILTER_KEYS,
    loadSchoolStudentsSearchParams,
} from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Kursanci szkoły',
    'Przeglądaj listę kursantów, ich statusy i najważniejsze informacje o szkoleniu.',
);
const StudentsPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const query = await loadSchoolStudentsSearchParams(searchParams);
    const {
        szukaj,
        kategoria,
        status,
        instruktor,
        platnosc,
        postep,
        etap,
        naleznosci,
        sortowanie,
        limit,
        offset,
    } = query;

    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['students:view'],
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

    const [students, summary, categories, offers] = await Promise.all([
        getSchoolStudents(slug, {
            search: szukaj,
            category: kategoria,
            status,
            instructor: instruktor,
            paymentStatus: platnosc,
            progress: postep,
            stage: etap,
            receivables: toReceivablesBucket(naleznosci),
            sortBy: sortowanie,
            limit,
            offset,
        }),
        // The tiles answer what the whole school looks like, not what this filter
        // shows: a shared `?szukaj=...` link must not read as the school's actual
        // state. `students.totalCount` stays filtered, it drives the pagination.
        getSchoolStudents(slug, { limit: 1, offset: 0 }),
        getLicenseCategories(),
        // The enrolment form picks a course from the price list, where the theory
        // and practice hours the regulation ties to a category are stated. Fetched
        // only for somebody who may enrol, so a reader does not pay for it.
        access.canManageStudents
            ? getSchoolCourseOffers(slug)
            : Promise.resolve([]),
    ]);

    const enrollableOffers = offers
        .filter((offer) => offer.isActive)
        .map((offer) => ({
            uuid: offer.uuid,
            label: `${offer.name || offer.categoryName} (kat. ${offer.category})`,
            basePrice: offer.basePrice,
        }));

    return (
        <StudentsAreaShell
            schoolDetails={schoolDetails}
            headerActions={
                access.canManageStudents ? (
                    enrollableOffers.length > 0 ? (
                        <StudentEnrollmentDialog
                            schoolSlug={slug}
                            offers={enrollableOffers}
                            branchChoices={schoolDetails.branchChoices}
                        />
                    ) : (
                        // A school with no course to enrol onto gets a way to
                        // build one, not a form it cannot finish: the hours the
                        // regulation ties to a category live on the offer.
                        <Button asChild variant="outline">
                            <Link
                                href={schoolRoutes.pricing.format({
                                    schoolSlug: slug,
                                })}
                            >
                                Dodaj kurs do cennika, żeby zapisywać kursantów
                            </Link>
                        </Button>
                    )
                ) : undefined
            }
        >
            <StudentsSummaryCards
                totalCount={summary.totalCount}
                activeCount={summary.activeCount}
                withoutInstructorCount={summary.withoutInstructorCount}
                unpaidCount={summary.unpaidCount}
                canAssignInstructors={access.canManageStudents}
                canCheckPayments={access.canViewFinances}
                dataScope={access.dataScope}
            />

            <StudentsList
                schoolSlug={slug}
                students={students.items}
                totalCount={students.totalCount}
                categories={categories}
                role={access}
                // Sorting is not on this list: it reorders rows, it never
                // removes one, so an empty list can never be its fault.
                filtered={
                    Boolean(szukaj || kategoria) ||
                    STUDENT_SHEET_FILTER_KEYS.some((key) =>
                        Boolean(safeGet(query, key)),
                    )
                }
            />
        </StudentsAreaShell>
    );
};

export default StudentsPage;
