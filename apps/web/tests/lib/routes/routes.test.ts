import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { driverZoneRoutes } from '@/lib/routes/driver-zone';
import { myCourseRoutes } from '@/lib/routes/my-courses';
import { appendQueryString, routePath } from '@/lib/routes/path';
import { getPaymentPricingPath, paymentRoutes } from '@/lib/routes/payments';
import { schoolRoutes } from '@/lib/routes/schools';
import { searchRoutes } from '@/lib/routes/search';
import { getTheoryDashboardPath, theoryRoutes } from '@/lib/routes/theory';

describe('application route builders', () => {
    it('formats school routes', () => {
        assert.equal(
            schoolRoutes.student.format({
                schoolSlug: 'school uuid',
                courseUuid: 'course/uuid',
            }),
            '/szkoly/school%20uuid/kursanci/course%2Fuuid',
        );
        assert.equal(
            schoolRoutes.studentTab.format({
                schoolSlug: 'school uuid',
                courseUuid: 'course/uuid',
                tab: 'lekcje',
            }),
            '/szkoly/school%20uuid/kursanci/course%2Fuuid/lekcje',
        );
        assert.equal(
            schoolRoutes.school.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/szkola',
        );
        assert.equal(
            schoolRoutes.schoolData.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/szkola/dane',
        );
        assert.equal(
            schoolRoutes.schoolWorkingHours.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/szkola/godziny-pracy',
        );
        assert.equal(
            schoolRoutes.schoolOrganization.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/szkola/organizacja',
        );
        assert.equal(
            schoolRoutes.schoolPreferences.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/szkola/preferencje',
        );
        assert.equal(
            schoolRoutes.schoolCalendar.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/szkola/kalendarz',
        );
        assert.equal(
            schoolRoutes.lessonCalendar.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/lekcje/kalendarz',
        );
        assert.equal(
            schoolRoutes.mySchedule.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/szkola/moj-grafik',
        );
        assert.equal(
            schoolRoutes.vacations.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/szkola/urlopy',
        );
        assert.equal(
            schoolRoutes.extraAvailability.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/szkola/dodatkowa-dostepnosc',
        );
        assert.equal(
            schoolRoutes.operations.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/operacje',
        );
        assert.equal(
            schoolRoutes.operationsTab.format({
                schoolSlug: 'school-uuid',
                tab: 'kolejka',
            }),
            '/szkoly/school-uuid/operacje/kolejka',
        );
        assert.equal(
            schoolRoutes.lessons.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/lekcje',
        );
        assert.equal(
            schoolRoutes.lessonTab.format({
                schoolSlug: 'school-uuid',
                tab: 'nadchodzace',
            }),
            '/szkoly/school-uuid/lekcje/nadchodzace',
        );
        assert.equal(
            schoolRoutes.studentsWaitingInstructor.format({
                schoolSlug: 'school-uuid',
            }),
            '/szkoly/school-uuid/kursanci/oczekujacy',
        );
        assert.equal(
            schoolRoutes.documents.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/kursanci/dokumenty',
        );
        assert.equal(
            schoolRoutes.exams.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/kursanci/egzaminy',
        );
        assert.equal(
            schoolRoutes.preferredInstructorQueue.format({
                schoolSlug: 'school-uuid',
                instructorUuid: 'instructor uuid',
            }),
            '/szkoly/school-uuid/kursanci/oczekujacy/instruktorzy/instructor%20uuid',
        );
        assert.equal(
            schoolRoutes.staffRequests.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/pracownicy/oczekujacy',
        );
        assert.equal(
            schoolRoutes.vehiclesTab.format({
                schoolSlug: 'school-uuid',
                tab: 'serwis',
            }),
            '/szkoly/school-uuid/pojazdy/serwis',
        );
        assert.equal(
            schoolRoutes.financesTab.format({
                schoolSlug: 'school-uuid',
                tab: 'platnosci',
            }),
            '/szkoly/school-uuid/finanse/platnosci',
        );
        assert.equal(
            schoolRoutes.reviewsTab.format({
                schoolSlug: 'school-uuid',
                tab: 'zdawalnosc',
            }),
            '/szkoly/school-uuid/opinie/zdawalnosc',
        );
        assert.equal(
            schoolRoutes.financeOffer.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/finanse/oferta',
        );
        assert.equal(
            schoolRoutes.financeOfferTab.format({
                schoolSlug: 'school-uuid',
                tab: 'cennik',
            }),
            '/szkoly/school-uuid/finanse/oferta/cennik',
        );
        assert.equal(
            schoolRoutes.pricing.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/finanse/oferta/cennik',
        );
        assert.equal(
            schoolRoutes.services.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/finanse/oferta/uslugi',
        );
        assert.equal(
            schoolRoutes.serviceOrders.format({ schoolSlug: 'school-uuid' }),
            '/szkoly/school-uuid/finanse/oferta/zamowienia',
        );
    });

    it('formats driver zone routes', () => {
        assert.equal(driverZoneRoutes.hub.format(), '/strefa-kierowcy');
        assert.equal(
            driverZoneRoutes.educationalMaterials.format(),
            '/strefa-kierowcy/materialy',
        );
        assert.equal(
            driverZoneRoutes.materialComparison.format(),
            '/strefa-kierowcy/narzedzia/porownywarka-materialow',
        );
        assert.equal(
            driverZoneRoutes.mySubmissions.format(),
            '/strefa-kierowcy/moje-zgloszenia',
        );
        assert.equal(
            driverZoneRoutes.forMe.format(),
            '/strefa-kierowcy/dla-mnie',
        );
        assert.equal(
            driverZoneRoutes.legalUpdates.format(),
            '/strefa-kierowcy/aktualnosci',
        );
        assert.equal(
            driverZoneRoutes.careerRequirementCalculator.format(),
            '/strefa-kierowcy/kariera-kierowcy/kalkulator',
        );
        assert.equal(
            driverZoneRoutes.educationalMaterialSubmission.format(),
            '/strefa-kierowcy/materialy/zglos',
        );
        assert.equal(
            driverZoneRoutes.educationalMaterialDetails.format({
                postUuid: 'post uuid',
            }),
            '/strefa-kierowcy/materialy/post%20uuid',
        );
        assert.equal(
            driverZoneRoutes.legalUpdateDetails.format({
                postUuid: 'post-uuid',
            }),
            '/strefa-kierowcy/aktualnosci/post-uuid',
        );
        assert.equal(
            driverZoneRoutes.jobOffers.format(),
            '/strefa-kierowcy/praca',
        );
        assert.equal(
            driverZoneRoutes.jobOfferDetails.format({
                postUuid: 'post-uuid',
            }),
            '/strefa-kierowcy/praca/post-uuid',
        );
    });

    it('formats my course routes', () => {
        assert.equal(myCourseRoutes.list.format(), '/moje-kursy');
        assert.equal(
            myCourseRoutes.drivingHourBalances.format(),
            '/moje-kursy/jazdy-doszkalajace',
        );
        assert.equal(
            myCourseRoutes.serviceOrders.format(),
            '/moje-kursy/uslugi',
        );
        assert.equal(
            myCourseRoutes.details.format({ courseUuid: 'course-uuid' }),
            '/moje-kursy/course-uuid',
        );
    });

    it('formats search routes', () => {
        assert.equal(searchRoutes.schools.format(), '/wyszukiwarka/szkoly');
        assert.equal(
            searchRoutes.courseCheckoutSuccess.format({
                courseUuid: 'course-uuid',
            }),
            '/wyszukiwarka/kursy/course-uuid/platnosc/sukces',
        );
    });

    it('formats payment routes', () => {
        assert.equal(
            paymentRoutes.checkoutResult.format({
                sessionUuid: 'session uuid',
            }),
            '/platnosci/session%20uuid',
        );
        assert.equal(paymentRoutes.account.format(), '/profil/platnosci');
        assert.equal(paymentRoutes.pricing.format(), '/platnosci/cennik');
        assert.equal(
            getPaymentPricingPath('theory'),
            '/platnosci/cennik#teoria',
        );
        assert.equal(
            getPaymentPricingPath('premium'),
            '/platnosci/cennik#premium',
        );
        assert.equal(
            paymentRoutes.complaintAdmin.format(),
            '/platnosci/reklamacje',
        );
        assert.equal(
            paymentRoutes.operationsAdmin.format(),
            '/platnosci/operacje',
        );
    });

    it('formats theory routes with license category query', () => {
        assert.equal(
            theoryRoutes.category.format({ categoryId: 'basic' }),
            '/teoria/kategorie/basic',
        );
        assert.equal(getTheoryDashboardPath('B'), '/teoria?licenseCategory=B');
    });

    it('appends query strings only when present', () => {
        assert.equal(
            appendQueryString('/wyszukiwarka/szkoly', 'category=B'),
            '/wyszukiwarka/szkoly?category=B',
        );
        assert.equal(
            appendQueryString('/wyszukiwarka/szkoly', ''),
            '/wyszukiwarka/szkoly',
        );
    });

    it('throws when a route param is missing at runtime', () => {
        const route = routePath('/szkoly/{schoolSlug}');

        assert.throws(
            () =>
                route.format({
                    schoolSlug: '',
                }),
            /Missing value for route param/,
        );
    });
});
