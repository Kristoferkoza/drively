import { getCurrentUser } from '@/server';

import { DrivingProgressCard } from './components/DrivingProgressCard';
import { MotivationBanner } from './components/MotivationBanner';
import { QuickActions } from './components/QuickActions';
import { TheoryProgressCard } from './components/TheoryProgressCard';
import { WelcomeHeader } from './components/WelcomeHeader';
import { getUserData } from './lib/constants';

const getWelcomeName = (
    user: Awaited<ReturnType<typeof getCurrentUser>>,
): string => {
    if (!user) return 'Kursancie';

    const firstName = user.firstName.trim();
    if (firstName) return firstName;

    return user.email.split('@')[0] || 'Kursancie';
};

export default async function DashboardPage() {
    const currentUser = await getCurrentUser();
    const userData = getUserData({ name: getWelcomeName(currentUser) });

    return (
        <div className="space-y-6">
            <WelcomeHeader
                userName={userData.name}
                progressSummary="Jesteś w połowie drogi do prawa jazdy!"
            />

            <MotivationBanner
                streak={userData.streak}
                nextMilestone={userData.nextMilestone}
            />

            <div className="space-y-4">
                <TheoryProgressCard
                    questionsCompleted={userData.questionsCompleted}
                    totalQuestions={userData.totalQuestions}
                />

                <DrivingProgressCard
                    hoursCompleted={userData.hoursCompleted}
                    totalHours={userData.totalHours}
                    nextTopics={userData.recentTopics}
                />
            </div>

            <QuickActions />
        </div>
    );
}
