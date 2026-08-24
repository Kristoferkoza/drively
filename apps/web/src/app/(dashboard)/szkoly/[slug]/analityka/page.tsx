import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { SchoolAreaForbidden } from '../shared/components/SchoolAreaForbidden';
import { CapacityPlanSection } from './CapacityPlanSection';
import { DocumentationReportSection } from './DocumentationReportSection';
import { FleetReportSection } from './FleetReportSection';
import { ReceivablesAgingSection } from './ReceivablesAgingSection';
import { ReviewQualitySection } from './ReviewQualitySection';
import { SchoolAnalyticsCharts } from './SchoolAnalyticsCharts';
import { SchoolFunnelSection } from './SchoolFunnelSection';
import { ServiceSlaSection } from './ServiceSlaSection';
import { StudentPipelineSection } from './StudentPipelineSection';
import { TrainingFunnelSection } from './TrainingFunnelSection';
import {
    rawCapacityPlanSchema,
    rawDocumentationReportSchema,
    rawFleetReportSchema,
    rawReceivablesAgingSchema,
    rawReviewQualitySchema,
    rawSchoolAnalyticsSchema,
    rawSchoolFunnelSchema,
    rawSchoolSlaSchema,
    rawStudentPipelineSchema,
    rawTrainingFunnelSchema,
} from './analytics-schemas';

export const metadata = privatePageMetadata(
    'Analityka i raporty',
    'Trendy, zdawalność i wyniki szkoły jazdy w jednym miejscu.',
);

// L26-AN-05: the page used to say "reports are coming". It now answers the four
// questions the owner actually asks, deliberately four and not twenty, because
// a dashboard nobody reads is worse than a few numbers that matter.
const SchoolAnalyticsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    // Same door as the tile: the backend registry decides who reaches the
    // module, and this route re-checks it rather than trusting the nav. Two
    // unrelated capabilities open it, so the denial names the section instead of
    // whichever one happens to be listed first. Not `students:view`
    // (QA-DESIGN-031): for an instructor that capability means "only my
    // students", so it cannot open a report that aggregates the whole
    // school's roster.
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['reviews:view', 'finances:view'],
        denyAs: 'section:analytics',
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }

    // The module door is wider than the data endpoint's gate: a member with
    // only `finances:view` reaches this page and gets a 403 from the API. That
    // is a real answer ("this module is not yours"), not a missing page, so it
    // renders ForbiddenState, collapsing it into notFound() would 404 someone
    // on a tile the product had just offered them (DS-04).
    const analytics = await queryOrForbidden(
        schoolsApiPaths.membershipAnalytics.format({ schoolSlug: slug }),
        rawSchoolAnalyticsSchema,
        { nullableStatuses: [401, 404] },
    );
    if (!analytics) notFound();

    /*
     * The remaining nine reports are fetched together, not one after another.
     *
     * They were sequential, so the page cost ten round trips to the backend in a
     * single render and took about 1.6 s locally, long enough for the panel's
     * loading screen to appear and then be replaced by a different layout. Nothing
     * here depends on anything else here, so the wait is now the slowest single
     * report rather than the sum of ten.
     *
     * The gate above stays sequential on purpose: `analytics` decides whether this
     * page exists at all, and firing nine more requests before that answer is known
     * would ask the backend for reports on behalf of somebody who may not have the
     * page. One round trip, then nine in parallel.
     *
     * Each report keeps its own permission story. `queryOrForbidden` turns a 403
     * into the FORBIDDEN sentinel rather than throwing, so a reader who may see the
     * roster but not the money still gets the page, with the money section absent
     * (DS-04). That is also why this is `Promise.all` and not `allSettled`: none of
     * these rejects on a refusal.
     */
    const [
        funnel,
        training,
        pipeline,
        sla,
        capacity,
        documentation,
        fleet,
        quality,
        aging,
    ] = await Promise.all([
        // Same gate as the analytics payload, so a member who is forbidden one is
        // forbidden the other and the page shows a single honest answer.
        queryOrForbidden(
            schoolsApiPaths.membershipAnalyticsFunnel.format({
                schoolSlug: slug,
            }),
            rawSchoolFunnelSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-07: the operational half, from an inquiry to the state exam.
        queryOrForbidden(
            schoolsApiPaths.membershipTrainingFunnel.format({
                schoolSlug: slug,
            }),
            rawTrainingFunnelSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10: the snapshot next to the cohort, where the open courses stand.
        queryOrForbidden(
            schoolsApiPaths.membershipStudentPipeline.format({
                schoolSlug: slug,
            }),
            rawStudentPipelineSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 2/8: how long the school makes people wait.
        queryOrForbidden(
            schoolsApiPaths.membershipServiceSla.format({ schoolSlug: slug }),
            rawSchoolSlaSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 5/8: will the school get through its contracted hours.
        queryOrForbidden(
            schoolsApiPaths.membershipCapacityPlan.format({ schoolSlug: slug }),
            rawCapacityPlanSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 8/8. Gated on `documents:view`, which this page does not
        // require, so a 403 here is an ordinary outcome for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipDocumentationReport.format({
                schoolSlug: slug,
            }),
            rawDocumentationReportSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 7/8. Gated on `vehicles:view`, same story.
        queryOrForbidden(
            schoolsApiPaths.membershipFleetReport.format({ schoolSlug: slug }),
            rawFleetReportSchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 6/8. Gated on `reviews:view`, which this page does not
        // require, so the section simply does not render for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipReviewQuality.format({
                schoolSlug: slug,
            }),
            rawReviewQualitySchema,
            { nullableStatuses: [401, 404] },
        ),
        // L26-AN-10 slice 3/8: what the school is owed. Gated on `finances:view`,
        // narrower than this page.
        queryOrForbidden(
            schoolsApiPaths.membershipReceivablesAging.format({
                schoolSlug: slug,
            }),
            rawReceivablesAgingSchema,
            { nullableStatuses: [401, 404] },
        ),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Analityka i raporty"
                description="Trendy, zdawalność i wyniki szkoły w jednym miejscu"
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            {isForbidden(analytics) ? (
                <ForbiddenState
                    title="Analityka jest poza Twoim zakresem"
                    description="Zestawienia obejmują dane kursantów całej szkoły. Poproś właściciela o uprawnienie „Kursanci: podgląd”, jeśli potrzebujesz tych liczb."
                    titleAs="h2"
                />
            ) : (
                <>
                    {funnel && !isForbidden(funnel) && (
                        <SchoolFunnelSection funnel={funnel} />
                    )}
                    {training && !isForbidden(training) && (
                        <TrainingFunnelSection funnel={training} />
                    )}
                    {pipeline && !isForbidden(pipeline) && (
                        <StudentPipelineSection
                            pipeline={pipeline}
                            schoolSlug={slug}
                        />
                    )}
                    {sla && !isForbidden(sla) && (
                        <ServiceSlaSection sla={sla} />
                    )}
                    {capacity && !isForbidden(capacity) && (
                        <CapacityPlanSection plan={capacity} />
                    )}
                    {documentation && !isForbidden(documentation) && (
                        <DocumentationReportSection
                            documentation={documentation}
                        />
                    )}
                    {fleet && !isForbidden(fleet) && (
                        <FleetReportSection fleet={fleet} />
                    )}
                    {quality && !isForbidden(quality) && (
                        <ReviewQualitySection quality={quality} />
                    )}
                    {aging &&
                        (isForbidden(aging) ? (
                            <ForbiddenState
                                title="Należności są poza Twoim zakresem"
                                description="Zestawienie zaległości to dane finansowe szkoły. Poproś właściciela o uprawnienie „Finanse: podgląd”, jeśli ich potrzebujesz."
                                titleAs="h2"
                            />
                        ) : (
                            <ReceivablesAgingSection
                                aging={aging}
                                schoolSlug={slug}
                            />
                        ))}
                    <SchoolAnalyticsCharts analytics={analytics} />
                </>
            )}
        </div>
    );
};

export default SchoolAnalyticsPage;
