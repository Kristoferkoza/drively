import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { getDashboardNavState } from '../lib/api';
import { getDriverZonePanelData } from '../strefa-kierowcy/lib/panel/activeCourse';
import { getDriverZoneMoves } from '../strefa-kierowcy/lib/panel/nextMoves';
import { CourseBlock } from './components/CourseBlock';
import { StartBlock } from './components/StartBlock';
import { TheoryBlock } from './components/TheoryBlock';
import { WorkBlock } from './components/WorkBlock';
import {
    orderHomeBlocks,
    resolveHomeBlocks,
    type HomeBlockKey,
} from './lib/blocks';
import { hasOverdueWork } from './lib/workDay';
import { getWorkDay } from './lib/workDayApi';

export const metadata = privatePageMetadata(
    'Strona główna',
    'Najważniejsze rzeczy z Twojego konta, zebrane w jednym miejscu.',
);

/**
 * Never "Kursancie": this screen is also opened by the people who teach, and
 * greeting them as learners was the loudest thing wrong with it.
 */
const getGreeting = (
    user: Awaited<ReturnType<typeof getCurrentUser>>,
): string => {
    const firstName = user?.firstName.trim();

    return firstName ? `Dzień dobry, ${firstName}` : 'Dzień dobry';
};

const DashboardPage = async () => {
    const [currentUser, navState] = await Promise.all([
        getCurrentUser(),
        getDashboardNavState(),
    ]);

    // Blocks are chosen from what this person has, never from what they are
    // called.
    const qualifying = resolveHomeBlocks({
        schoolCount: navState.schools.length,
        hasEnrollments: navState.hasEnrollments,
        hasTheoryActivity: navState.hasTheoryActivity,
        hideLearningSection: navState.hideLearningSection,
    });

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
            now: new Date(),
        }).some((move) => move.urgency === 'overdue')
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

                if (block === 'course') {
                    return <CourseBlock key={block} marker={marker} />;
                }

                if (block === 'theory') {
                    return (
                        <TheoryBlock
                            key={block}
                            courseCategoryCode={courseCategoryCode}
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
