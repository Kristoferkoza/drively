import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import type { SchoolMembership } from '../../lib/schemas';

export const SchoolDetailsCards = ({
    schoolDetails,
}: {
    schoolDetails: SchoolMembership;
}) => {
    const p = schoolDetails.permissions;

    const showUpcomingLessons = p.canTeachLessons || p.canViewStudents;
    const showVehicles = p.canTeachLessons || p.canEditSchoolSettings;
    const showStaff = p.canViewStaff || p.canApproveStaff;

    const showMyAvailability = p.canTeachLessons;
    const showSchoolAvailability = p.canViewStaff || p.canEditSchoolSettings;

    const showStudents = p.canViewStudents;
    const showFinances = p.canViewFinances;

    const showCoursesAndPricing = p.canEditSchoolSettings;

    const showReviewsAndPassRate =
        p.canTeachLessons ||
        p.canViewStudents ||
        p.canApproveStaff ||
        p.canEditSchoolSettings;

    const showReports =
        p.canApproveStaff || p.canEditSchoolSettings || p.canViewFinances;

    const hasRightCol = showVehicles || showStaff;
    const upcomingColSpan = hasRightCol ? 'xl:col-span-8' : 'xl:col-span-12';

    const availColSpan =
        showMyAvailability && showSchoolAvailability
            ? 'xl:col-span-6'
            : 'xl:col-span-12';

    return (
        <section className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 xl:grid-cols-12 xl:gap-6">
            {/* Primary / wide card */}
            {showUpcomingLessons && (
                <div className={`md:col-span-1 ${upcomingColSpan}`}>
                    <UpcomingLessonsCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}

            {/* Right column */}
            {hasRightCol && (
                <div className="md:col-span-1 xl:col-span-4">
                    <div className="grid gap-4 md:gap-5">
                        {showVehicles && (
                            <VehiclesCard schoolUuid={schoolDetails.uuid} />
                        )}
                        {showStaff && (
                            <StaffCard schoolUuid={schoolDetails.uuid} />
                        )}
                    </div>
                </div>
            )}

            {/* Availability row */}
            {showMyAvailability && (
                <div className={`md:col-span-1 ${availColSpan}`}>
                    <MyAvailabilityCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}
            {showSchoolAvailability && (
                <div className={`md:col-span-1 ${availColSpan}`}>
                    <SchoolInfoCard schoolUuid={schoolDetails.uuid} />
                </div>
            )}

            {/* 12) Announcements Card (placeholder) */}
            <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                <div className="flex items-center justify-between">
                    <h3 className="font-bold">Ogłoszenia</h3>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">
                    Placeholder: lista ogłoszeń dla pracowników (np. szkolenia,
                    zmiany organizacyjne), statusy przeczytania.
                </p>
            </div>

            {/* Students Card */}
            {showStudents && (
                <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                    <h3 className="font-bold">Uczniowie</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: lista uczniów + PKK + postępy (zgodnie z
                        planem).
                    </p>
                </div>
            )}

            {/* 7) Reviews & pass rate (placeholder) */}
            {showReviewsAndPassRate && (
                <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                    <h3 className="font-bold">Opinie i zdawalność</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: ocena, liczba opinii, podstawowe statystyki
                        zdawalności, trendy.
                    </p>
                </div>
            )}

            {/* 1) Courses & pricing (placeholder) */}
            {showCoursesAndPricing && (
                <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                    <h3 className="font-bold">Kursy i cennik</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: pakiety/kategorie, ceny, dopłaty, promocje,
                        edycja oferty.
                    </p>
                </div>
            )}

            {/* 10) Reports (placeholder) */}
            {showReports && (
                <div className="bg-background min-h-35 rounded-xl border p-4 md:col-span-1 xl:col-span-6">
                    <h3 className="font-bold">Raporty i dokumenty</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: generator raportów (kursanci, jazdy,
                        rozliczenia), eksporty PDF/CSV, szablony dokumentów.
                    </p>
                </div>
            )}

            {/* Finance Card */}
            {showFinances && (
                <div className="md:col-span-2 xl:col-span-12">
                    <div className="bg-background min-h-35 rounded-xl border p-4">
                        <h3 className="font-bold">Finanse</h3>
                        <p className="text-muted-foreground mt-1 text-sm">
                            Placeholder: rozliczenia, faktury, raporty
                            finansowe.
                        </p>
                    </div>
                </div>
            )}
        </section>
    );
};
