import { MyAvailabilityCard } from '../(my-availability)/components/MyAvailabilityCard';
import { SchoolInfoCard } from '../(school-info)/components/SchoolInfoCard';
import { StaffCard } from '../(staff)/components/StaffCard';
import { UpcomingLessonsCard } from '../(upcoming-lessons)/components/UpcomingLessonsCard';
import { VehiclesCard } from '../(vehicles)/components/VehiclesCard';
import type { SchoolDetails } from '../lib/schemas';

export const SchoolDetailsCards = ({
    schoolDetails,
}: {
    schoolDetails: SchoolDetails;
}) => {
    const p = schoolDetails.permissions;

    const showUpcomingLessons = p.canTeachLessons || p.canViewStudents;
    const showVehicles = p.canTeachLessons || p.canEditSchoolSettings;
    const showStaff = p.canViewStaff || p.canApproveStaff;

    const showMyAvailability = p.canTeachLessons;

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

    return (
        <section className="flex flex-col gap-4 md:gap-5">
            {showUpcomingLessons && (
                <UpcomingLessonsCard schoolUuid={schoolDetails.uuid} />
            )}

            {showVehicles && <VehiclesCard schoolUuid={schoolDetails.uuid} />}

            {showStaff && <StaffCard schoolUuid={schoolDetails.uuid} />}

            {showMyAvailability && (
                <MyAvailabilityCard schoolUuid={schoolDetails.uuid} />
            )}

            <SchoolInfoCard schoolDetails={schoolDetails} />

            {/* Announcements Card (placeholder) */}
            <div className="bg-background min-h-35 rounded-xl border p-4">
                <div className="flex items-center justify-between">
                    <h3 className="font-bold">Ogłoszenia</h3>
                </div>
                <p className="text-muted-foreground mt-1 text-sm">
                    Placeholder: lista ogłoszeń dla pracowników (np. szkolenia,
                    zmiany organizacyjne), statusy przeczytania.
                </p>
            </div>

            {showStudents && (
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    <h3 className="font-bold">Uczniowie</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: lista uczniów + PKK + postępy (zgodnie z
                        planem).
                    </p>
                </div>
            )}

            {showReviewsAndPassRate && (
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    <h3 className="font-bold">Opinie i zdawalność</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: ocena, liczba opinii, podstawowe statystyki
                        zdawalności, trendy.
                    </p>
                </div>
            )}

            {showCoursesAndPricing && (
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    <h3 className="font-bold">Kursy i cennik</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: pakiety/kategorie, ceny, dopłaty, promocje,
                        edycja oferty.
                    </p>
                </div>
            )}

            {showReports && (
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    <h3 className="font-bold">Raporty i dokumenty</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: generator raportów (kursanci, jazdy,
                        rozliczenia), eksporty PDF/CSV, szablony dokumentów.
                    </p>
                </div>
            )}

            {showFinances && (
                <div className="bg-background min-h-35 rounded-xl border p-4">
                    <h3 className="font-bold">Finanse</h3>
                    <p className="text-muted-foreground mt-1 text-sm">
                        Placeholder: rozliczenia, faktury, raporty finansowe.
                    </p>
                </div>
            )}
        </section>
    );
};
