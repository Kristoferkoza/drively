import { redirect } from 'next/navigation';

import { DashboardHeader } from '@/components/DashboardHeader';

import { paymentRoutes } from '@/lib/routes';
import { privatePageMetadata } from '@/lib/seo/metadata';
import { isActiveCourseStatus } from '@/lib/status/courses';
import { getCurrentUser } from '@/server';

import { getDashboardNavState } from '../lib/api';
import { getDriverZonePanelData } from '../strefa-kierowcy/lib/panel/active-course';
import {
    getDriverZoneMoves,
    isPressingMove,
} from '../strefa-kierowcy/lib/panel/next-moves';
import { getPendingJoinRequests } from '../szkoly/lib/api';
import { CourseBlock } from './components/CourseBlock';
import { JoinRequestBlock } from './components/JoinRequestBlock';
import { StartBlock } from './components/StartBlock';
import { TheoryBlock } from './components/TheoryBlock';
import { WorkBlock } from './components/WorkBlock';
import {
    orderHomeBlocks,
    resolveHomeBlocks,
    startsOnPaymentOperations,
    type HomeBlockKey,
} from './lib/blocks';
import { hasOverdueWork } from './lib/work-day';
import { getWorkDay } from './lib/work-day-api';

export const metadata = privatePageMetadata(
    'Strona główna',
    'Najważniejsze rzeczy z Twojego konta, zebrane w jednym miejscu.',
);

/** Never greets the reader as a learner: this screen is also opened by the people who teach. */
const getGreeting = (
    user: Awaited<ReturnType<typeof getCurrentUser>>,
): string => {
    const firstName = user?.firstName.trim();

    return firstName ? `Dzień dobry, ${firstName}` : 'Dzień dobry';
};

const DashboardPage = async () => {
    const [currentUser, navState, pendingJoinRequests] = await Promise.all([
        getCurrentUser(),
        getDashboardNavState(),
        getPendingJoinRequests(),
    ]);

    // Blocks are chosen from what this person has, never from what they are
    // called.
    const qualifying = resolveHomeBlocks({
        schoolCount: navState.schools.length,
        pendingJoinRequestCount: pendingJoinRequests.length,
        hasEnrollments: navState.hasEnrollments,
        hasTheoryActivity: navState.hasTheoryActivity,
        hideLearningSection: navState.hideLearningSection,
    });
    if (startsOnPaymentOperations(qualifying, navState.isPaymentAdmin)) {
        redirect(paymentRoutes.operationsAdmin.format());
    }

    // Only what a qualifying block needs, in parallel. The panel data is cached
    // per request, so the course block asks for it again for free.
    const [workDay, panel] = await Promise.all([
        qualifying.includes('work') ? getWorkDay() : Promise.resolve([]),
        qualifying.includes('course') || qualifying.includes('theory')
            ? getDriverZonePanelData()
            : Promise.resolve(null),
    ]);

    // A block holding something late outranks the reading order (DESIGN.md).
    const overdue = new Set<HomeBlockKey>();
    if (hasOverdueWork(workDay)) overdue.add('work');
    if (
        panel?.course &&
        getDriverZoneMoves({
            readiness: panel.readiness,
            course: panel.course,
            lessonCards: panel.lessonCards,
            now: new Date(),
        }).some(isPressingMove)
    ) {
        overdue.add('course');
    }

    const blocks = orderHomeBlocks(qualifying, overdue);
    const courseCategoryCode = panel?.course?.category ?? undefined;

    return (
        <div className="space-y-6">
            <DashboardHeader
                title={getGreeting(currentUser)}
                description="Najważniejsze rzeczy z Twojego konta, zebrane w jednym miejscu."
            />

            {blocks.map((block, index) => {
                // One card per view carries the section marker, and it is the
                // one that came out on top (DESIGN.md).
                const marker = index === 0;

                if (block === 'start') {
                    return <StartBlock key={block} marker={marker} />;
                }

                if (block === 'work') {
                    return (
                        <WorkBlock
                            key={block}
                            schools={navState.schools}
                            entries={workDay}
                            marker={marker}
                        />
                    );
                }

                if (block === 'joinRequest') {
                    return (
                        <JoinRequestBlock
                            key={block}
                            requests={pendingJoinRequests}
                            marker={marker}
                        />
                    );
                }

                if (block === 'course') {
                    return <CourseBlock key={block} marker={marker} />;
                }

                if (block === 'theory') {
                    return (
                        <TheoryBlock
                            key={block}
                            courseCategoryCode={courseCategoryCode}
                            forExam={Boolean(
                                panel?.course &&
                                isActiveCourseStatus(panel.course.status),
                            )}
                            marker={marker}
                        />
                    );
                }

                return null;
            })}
        </div>
    );
};

export default DashboardPage;
