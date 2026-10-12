import { BookOpen, Target } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

import {
    getExamResumeLabel,
    withResumedExamSession,
} from '@/app/(dashboard)/teoria/lib/exam-start';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCode,
} from '@/app/(dashboard)/teoria/lib/license-categories';
import { getTheoryHrefWithLicenseCategory } from '@/app/(dashboard)/teoria/lib/license-category-url';
import { getTheorySummary } from '@/app/(dashboard)/teoria/lib/theory-summary';
import {
    calculatePercent,
    formatNumber,
    formatPercent,
} from '@/lib/formatters/number';
import { theoryRoutes } from '@/lib/routes';

import { HomeBlockCard } from './HomeBlockCard';

// Only for somebody who has opened theory, so an employee who never answered a
// question gets no card reading zero. The category follows the course, so a C
// course is not measured against B.
export const TheoryBlock = async ({
    courseCategoryCode,
    forExam,
    marker = false,
}: {
    courseCategoryCode?: string;
    /** Only a running course is preparing for an exam; a graduate is not. */
    forExam: boolean;
    marker?: boolean;
}) => {
    const licenseCategories = await getTheoryLicenseCategories();
    const licenseCategoryCode = resolveTheoryLicenseCategoryCode(
        courseCategoryCode,
        licenseCategories,
    );
    const summary = await getTheorySummary(licenseCategoryCode);
    // A running mock exam is the next thing to do here, ahead of practising.
    const inProgressExam = summary.inProgressExam;

    const hasQuestions = summary.totalQuestions > 0;
    const percent = calculatePercent(
        summary.answeredQuestions,
        summary.totalQuestions,
    );

    return (
        <HomeBlockCard
            icon={BookOpen}
            eyebrow={
                forExam
                    ? 'Przygotowanie do egzaminu'
                    : 'Przepisy ruchu drogowego'
            }
            title="Teoria"
            actionLabel={
                inProgressExam
                    ? getExamResumeLabel(inProgressExam)
                    : 'Ucz się teorii'
            }
            actionHref={
                inProgressExam
                    ? withResumedExamSession(
                          getTheoryHrefWithLicenseCategory(
                              theoryRoutes.exam.format(),
                              licenseCategoryCode,
                          ),
                          inProgressExam.sessionId,
                      )
                    : theoryRoutes.dashboard.format()
            }
            marker={marker}
        >
            {hasQuestions ? (
                <>
                    <div className="mt-5 space-y-2">
                        <div className="flex items-baseline justify-between gap-2">
                            {/* Questions done at least once, not mastery, so the bar says what it counts. */}
                            <span className="text-muted-foreground text-sm tabular-nums">
                                Nauka pytań:{' '}
                                {formatNumber(summary.answeredQuestions)} z{' '}
                                {formatNumber(summary.totalQuestions)}
                            </span>
                            <span className="font-heading text-info-text text-lg font-bold tabular-nums">
                                {formatPercent(percent)}
                            </span>
                        </div>
                        <Progress
                            value={percent}
                            aria-label={`Nauka pytań: ${formatPercent(percent)}`}
                        />
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                        <Badge variant="default" showIcon={false}>
                            <Target
                                className="text-info-text size-3 shrink-0"
                                aria-hidden="true"
                            />
                            Skuteczność {formatPercent(summary.accuracy)}
                        </Badge>
                        <Badge
                            variant={
                                summary.mistakesCount > 0
                                    ? 'warning'
                                    : 'success'
                            }
                        >
                            Błędy: {formatNumber(summary.mistakesCount)}
                        </Badge>
                    </div>
                </>
            ) : (
                <p className="text-muted-foreground mt-4 text-sm">
                    Brak zaimportowanych pytań dla Twojej kategorii.
                </p>
            )}
        </HomeBlockCard>
    );
};
