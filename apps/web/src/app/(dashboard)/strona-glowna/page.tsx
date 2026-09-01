import { DashboardHeader } from '@/components/DashboardHeader';

import { privatePageMetadata } from '@/lib/seo/metadata';
import { getCurrentUser } from '@/server';

import { getDashboardNavState } from '../lib/api';
import { getDriverZonePanelData } from '../strefa-kierowcy/lib/panel/activeCourse';
import { CourseBlock } from './components/CourseBlock';
import { StartBlock } from './components/StartBlock';
import { TheoryBlock } from './components/TheoryBlock';
import { WorkBlock } from './components/WorkBlock';
import { orderHomeBlocks, resolveHomeBlocks } from './lib/blocks';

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
    // called. The order is fixed for now; the urgency exception arrives with
    // the work block, where both sources of overdue work are known at once.
    const blocks = orderHomeBlocks(
        resolveHomeBlocks({
            schoolCount: navState.schools.length,
            hasEnrollments: navState.hasEnrollments,
            hasTheoryActivity: navState.hasTheoryActivity,
            hideLearningSection: navState.hideLearningSection,
        }),
        new Set(),
    );

    // Only asked for when a block needs it, and cached, so the course block and
    // this lookup share one trip to the backend.
    const courseCategoryCode = blocks.includes('theory')
        ? ((await getDriverZonePanelData()).course?.category ?? undefined)
        : undefined;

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
