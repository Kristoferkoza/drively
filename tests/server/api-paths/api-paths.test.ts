import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { authApiPaths } from '@/server/api-paths/auth';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';
import { licensingApiPaths } from '@/server/api-paths/licensing';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { theoryApiPaths } from '@/server/api-paths/theory';

describe('api path builders', () => {
    it('formats dashboard paths', () => {
        assert.equal(dashboardApiPaths.nav.format(), '/api/v1/dashboard/nav/');
    });

    it('formats driver zone paths', () => {
        assert.equal(
            driverZoneApiPaths.posts.format(),
            '/api/v1/driver-zone/posts/',
        );
        assert.equal(
            driverZoneApiPaths.postKinds.format(),
            '/api/v1/driver-zone/post-kinds/',
        );
        assert.equal(
            driverZoneApiPaths.postFilters.format(),
            '/api/v1/driver-zone/post-filters/',
        );
        assert.equal(
            driverZoneApiPaths.educationalMaterialSubmissions.format(),
            '/api/v1/driver-zone/educational-material-submissions/',
        );
        assert.equal(
            driverZoneApiPaths.postDetail.format({ postUuid: 'post-uuid' }),
            '/api/v1/driver-zone/posts/post-uuid/',
        );
    });

    it('formats licensing paths', () => {
        assert.equal(
            licensingApiPaths.categories.format(),
            '/api/v1/licensing/categories/',
        );
    });

    it('formats payment paths', () => {
        assert.equal(
            paymentsApiPaths.products.format(),
            '/api/v1/payments/products/',
        );
        assert.equal(
            paymentsApiPaths.checkoutSession.format({
                sessionUuid: 'session-uuid',
            }),
            '/api/v1/payments/checkout-sessions/session-uuid/',
        );
        assert.equal(
            paymentsApiPaths.subscriptions.format(),
            '/api/v1/payments/subscriptions/',
        );
        assert.equal(
            paymentsApiPaths.subscriptionCancel.format({
                subscriptionUuid: 'subscription-uuid',
            }),
            '/api/v1/payments/subscriptions/subscription-uuid/cancel/',
        );
        assert.equal(
            paymentsApiPaths.checkoutSessionComplaintCancel.format({
                sessionUuid: 'session-uuid',
                complaintUuid: 'complaint-uuid',
            }),
            '/api/v1/payments/checkout-sessions/session-uuid/complaints/complaint-uuid/cancel/',
        );
        assert.equal(
            paymentsApiPaths.paymentComplaintAdminResolve.format({
                complaintUuid: 'complaint-uuid',
            }),
            '/api/v1/payments/admin/complaints/complaint-uuid/resolve/',
        );
        assert.equal(
            paymentsApiPaths.paymentOperationsSummary.format(),
            '/api/v1/payments/admin/operations/',
        );
    });

    it('formats auth paths', () => {
        assert.equal(authApiPaths.me.format(), '/api/v1/auth/me/');
        assert.equal(
            authApiPaths.googleLogin.format(),
            '/api/v1/auth/oauth/google/login/',
        );
        assert.equal(
            authApiPaths.facebookLogin.format(),
            '/api/v1/auth/oauth/facebook/login/',
        );
        assert.equal(
            authApiPaths.socialOnboardingComplete.format(),
            '/api/v1/auth/oauth/onboarding/complete/',
        );
        assert.equal(
            authApiPaths.notificationRead.format({
                notificationUuid: 'notification-uuid',
            }),
            '/api/v1/auth/notifications/notification-uuid/read/',
        );
    });

    it('formats school membership paths', () => {
        assert.equal(
            schoolsApiPaths.membershipCalendarRange.format({
                schoolUuid: 'school-uuid',
            }),
            '/api/v1/schools/memberships/school-uuid/calendar/range/',
        );
        assert.equal(
            schoolsApiPaths.membershipCalendarBookableSlotsGeneratePreview.format(
                {
                    schoolUuid: 'school-uuid',
                },
            ),
            '/api/v1/schools/memberships/school-uuid/calendar/bookable-slots/generate-preview/',
        );
        assert.equal(
            schoolsApiPaths.membershipCalendarBookableSlotsGenerateCommit.format(
                {
                    schoolUuid: 'school-uuid',
                },
            ),
            '/api/v1/schools/memberships/school-uuid/calendar/bookable-slots/generate-commit/',
        );
        assert.equal(
            schoolsApiPaths.membershipCalendarInstructorPreferences.format({
                schoolUuid: 'school-uuid',
            }),
            '/api/v1/schools/memberships/school-uuid/calendar/instructor-preferences/',
        );
        assert.equal(
            schoolsApiPaths.membershipLesson.format({
                schoolUuid: 'school-uuid',
                lessonUuid: 'lesson-uuid',
            }),
            '/api/v1/schools/memberships/school-uuid/lessons/lesson-uuid/',
        );
        assert.equal(
            schoolsApiPaths.membershipLessonNoShow.format({
                schoolUuid: 'school-uuid',
                lessonUuid: 'lesson-uuid',
            }),
            '/api/v1/schools/memberships/school-uuid/lessons/lesson-uuid/no-show/',
        );
        assert.equal(
            schoolsApiPaths.membershipJoinRequestAction.format({
                schoolUuid: 'school-uuid',
                requestUuid: 'request-uuid',
                action: 'approve',
            }),
            '/api/v1/schools/memberships/school-uuid/join-requests/request-uuid/approve/',
        );
        assert.equal(
            schoolsApiPaths.membershipFinanceSettlement.format({
                schoolUuid: 'school-uuid',
            }),
            '/api/v1/schools/memberships/school-uuid/finances/settlement/',
        );
    });

    it('formats student course paths', () => {
        assert.equal(
            myCoursesApiPaths.serviceOrders.format(),
            '/api/v1/schools/my-service-orders/',
        );
        assert.equal(
            myCoursesApiPaths.serviceOrder.format({ orderUuid: 'order-uuid' }),
            '/api/v1/schools/my-service-orders/order-uuid/',
        );
        assert.equal(
            myCoursesApiPaths.documentUpload.format({
                courseUuid: 'course-uuid',
                documentUuid: 'document-uuid',
            }),
            '/api/v1/schools/my-courses/course-uuid/documents/document-uuid/upload/',
        );
    });

    it('formats theory paths', () => {
        assert.equal(
            theoryApiPaths.categoryQuestionAnswer.format({
                categoryId: 'basic',
                sourceQuestionId: 'question-uuid',
            }),
            '/api/v1/theory/categories/basic/questions/question-uuid/answer/',
        );
        assert.equal(
            theoryApiPaths.examSessionAnswers.format({
                sessionId: 'session-uuid',
            }),
            '/api/v1/theory/exam-sessions/session-uuid/answers/',
        );
    });
});
