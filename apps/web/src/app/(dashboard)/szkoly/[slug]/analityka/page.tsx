import { notFound } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';
import { EntitySummaryCards } from '@/components/entity';

import { isModuleEnabled } from '@/lib/feature-flags';
import { schoolRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { DATA_SCOPE_COUNT_NOTES, hasCapability } from '@/lib/work-permissions';
import { isForbidden, queryOrForbidden } from '@/server';
import { schoolsApiPaths } from '@/server/api-paths/schools';

import { getSchoolAccessOrForbidden, isSchoolAreaDenied } from '../lib/access';
import { AreaDenialState } from '../shared/components/AreaDenialState';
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
import { buildAnalyticsAnswers } from './analytics-answers';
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
    'Raporty szkoły: kursanci, jazdy, należności, dokumentacja, flota i opinie.',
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
        { nullableStatuses: [404] },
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
        // Counts steps in the catalogue and search, which the pilot does not have, so without
        // the marketplace the section is not fetched at all.
        isModuleEnabled('marketplace')
            ? // The one report here that refuses a narrowed reader instead of
              // narrowing: sessions on the public profile belong to no branch, so a refusal drops
              // only this section.
              queryOrForbidden(
                  schoolsApiPaths.membershipAnalyticsFunnel.format({
                      schoolSlug: slug,
                  }),
                  rawSchoolFunnelSchema,
                  { nullableStatuses: [404] },
              )
            : Promise.resolve(null),
        // The operational half, from an inquiry to the state exam.
        queryOrForbidden(
            schoolsApiPaths.membershipTrainingFunnel.format({
                schoolSlug: slug,
            }),
            rawTrainingFunnelSchema,
            { nullableStatuses: [404] },
        ),
        // The snapshot next to the cohort, where the open courses stand.
        queryOrForbidden(
            schoolsApiPaths.membershipStudentPipeline.format({
                schoolSlug: slug,
            }),
            rawStudentPipelineSchema,
            { nullableStatuses: [404] },
        ),
        // How long the school makes people wait.
        queryOrForbidden(
            schoolsApiPaths.membershipServiceSla.format({ schoolSlug: slug }),
            rawSchoolSlaSchema,
            { nullableStatuses: [404] },
        ),
        // Will the school get through its contracted hours.
        queryOrForbidden(
            schoolsApiPaths.membershipCapacityPlan.format({ schoolSlug: slug }),
            rawCapacityPlanSchema,
            { nullableStatuses: [404] },
        ),
        // Gated on `documents:view`, which this page does not
        // require, so a 403 here is an ordinary outcome for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipDocumentationReport.format({
                schoolSlug: slug,
            }),
            rawDocumentationReportSchema,
            { nullableStatuses: [404] },
        ),
        // Gated on `vehicles:view`, same story.
        queryOrForbidden(
            schoolsApiPaths.membershipFleetReport.format({ schoolSlug: slug }),
            rawFleetReportSchema,
            { nullableStatuses: [404] },
        ),
        // Gated on `reviews:view`, which this page does not
        // require, so the section simply does not render for a reader without it.
        queryOrForbidden(
            schoolsApiPaths.membershipReviewQuality.format({
                schoolSlug: slug,
            }),
            rawReviewQualitySchema,
            { nullableStatuses: [404] },
        ),
        // What the school is owed. Gated on `finances:view`,
        // narrower than this page.
        queryOrForbidden(
            schoolsApiPaths.membershipReceivablesAging.format({
                schoolSlug: slug,
            }),
            rawReceivablesAgingSchema,
            { nullableStatuses: [404] },
        ),
    ]);

    const answers = buildAnalyticsAnswers({
        capacity: capacity && !isForbidden(capacity) ? capacity : null,
        sla: sla && !isForbidden(sla) ? sla : null,
        aging: aging && !isForbidden(aging) ? aging : null,
    });
    // The report's gate is `documents:view`, the list's another, so a count links only for who may open it.
    const outstandingDocsHref = hasCapability(
        access.capabilities,
        'action:view_lesson_documentation',
    )
        ? schoolRoutes.lessonTab.format({
              schoolSlug: slug,
              tab: 'do-uzupelnienia',
          })
        : null;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title="Analityka i raporty"
                description="Raporty szkoły: kursanci, jazdy, należności, dokumentacja, flota i opinie."
                backLinkHref={schoolRoutes.dashboard.format({
                    schoolSlug: slug,
                })}
                backLinkText="Wróć do centrum szkoły"
            />

            {isForbidden(analytics) ? (
                <AreaDenialState denied="section:analytics" titleAs="h2" />
            ) : (
                <>
                    {/* Answers and trends come first; the reports below explain a number, so they follow it. */}
                    {answers.length > 0 && (
                        <EntitySummaryCards
                            items={answers}
                            className="grid-cols-1 sm:grid-cols-3 xl:grid-cols-3"
                        />
                    )}
                    <SchoolAnalyticsCharts
                        analytics={analytics}
                        scopeNote={DATA_SCOPE_COUNT_NOTES[access.dataScope]}
                    />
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
                        <ServiceSlaSection
                            sla={sla}
                            outstandingDocsHref={outstandingDocsHref}
                        />
                    )}
                    {capacity && !isForbidden(capacity) && (
                        <CapacityPlanSection plan={capacity} />
                    )}
                    {documentation && !isForbidden(documentation) && (
                        <DocumentationReportSection
                            documentation={documentation}
                            outstandingDocsHref={outstandingDocsHref}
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
                            <AreaDenialState
                                denied="section:receivables"
                                titleAs="h2"
                            />
                        ) : (
                            <ReceivablesAgingSection
                                aging={aging}
                                schoolSlug={slug}
                            />
                        ))}
                </>
            )}
        </div>
    );
};

export default SchoolAnalyticsPage;
