import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';
import { ForbiddenState } from '@/components/ForbiddenState';

import { isModuleEnabled } from '@/lib/feature-flags';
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

// The page used to say "reports are coming". It now answers the four
// questions the owner actually asks, deliberately four and not twenty, because
// a dashboard nobody reads is worse than a few numbers that matter.
const SchoolAnalyticsPage = async ({
    params,
}: {
    params: Promise<{ slug: string }>;
}) => {
    const { slug } = await params;

    // The backend registry decides who reaches the module and this route
    // re-checks it rather than trusting the nav. Not `students:view`: for an
    // instructor that means their own students, not the whole roster.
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

    // The module door is wider than the data endpoint's gate, so a member with
    // only `finances:view` gets a 403 here. That is a real answer, not a missing
    // page: `notFound()` would 404 someone on a tile just offered to them.
    const analytics = await queryOrForbidden(
        schoolsApiPaths.membershipAnalytics.format({ schoolSlug: slug }),
        rawSchoolAnalyticsSchema,
        { nullableStatuses: [401, 404] },
    );
    if (!analytics) notFound();

    /* The remaining nine reports are fetched together, so the wait is the slowest
       report rather than the sum of ten. The gate above stays sequential. */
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
        // This one counts steps taken in the catalogue and the search, which the
        // pilot does not have (SCOPE-04), so without the marketplace there is
        // nothing to count and the section drops out along with its heading.
        // Not fetched rather than fetched and hidden: a report nobody will read
        // is a request nobody should make.
        isModuleEnabled('marketplace')
            ? // The one report here that refuses a narrowed reader instead of
              // narrowing: it counts sessions on the public profile, which
              // belong to no branch. A refusal drops this section and leaves the
              // rest of the page, which is the honest shape for a number that
              // cannot be stated at that reach.
              queryOrForbidden(
                  schoolsApiPaths.membershipAnalyticsFunnel.format({
                      schoolSlug: slug,
                  }),
                  rawSchoolFunnelSchema,
                  { nullableStatuses: [401, 404] },
              )
            : Promise.resolve(null),
        // The operational half, from an inquiry to the state exam.
        queryOrForbidden(
            schoolsApiPaths.membershipTrainingFunnel.format({
                schoolSlug: slug,
            }),
            rawTrainingFunnelSchema,
            { nullableStatuses: [401, 404] },
        ),
        // The snapshot next to the cohort, where the open courses stand.
        queryOrForbidden(
            schoolsApiPaths.membershipStudentPipeline.format({
                schoolSlug: slug,
            }),
            rawStudentPipelineSchema,
            { nullableStatuses: [401, 404] },
        ),
        // How long the school makes people wait.
        queryOrForbidden(
            schoolsApiPaths.membershipServiceSla.format({ schoolSlug: slug }),
            rawSchoolSlaSchema,
            { nullableStatuses: [401, 404] },
        ),
        // Will the school get through its contracted hours.
        queryOrForbidden(
            schoolsApiPaths.membershipCapacityPlan.format({ schoolSlug: slug }),
            rawCapacityPlanSchema,
            { nullableStatuses: [401, 404] },
        ),
        // Gated on `documents:view`, which this page does not
        // require, so a 403 here is an ordinary outcome for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipDocumentationReport.format({
                schoolSlug: slug,
            }),
            rawDocumentationReportSchema,
            { nullableStatuses: [401, 404] },
        ),
        // Gated on `vehicles:view`, same story.
        queryOrForbidden(
            schoolsApiPaths.membershipFleetReport.format({ schoolSlug: slug }),
            rawFleetReportSchema,
            { nullableStatuses: [401, 404] },
        ),
        // Gated on `reviews:view`, which this page does not
        // require, so the section simply does not render for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipReviewQuality.format({
                schoolSlug: slug,
            }),
            rawReviewQualitySchema,
            { nullableStatuses: [401, 404] },
        ),
        // What the school is owed. Gated on `finances:view`,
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
