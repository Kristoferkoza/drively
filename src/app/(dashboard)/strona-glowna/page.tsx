import { DrivingProgressCard } from './components/DrivingProgressCard';
import { MotivationBanner } from './components/MotivationBanner';
import { QuickActions } from './components/QuickActions';
import { TheoryProgressCard } from './components/TheoryProgressCard';
import { WelcomeHeader } from './components/WelcomeHeader';
import { getUserData } from './lib/constants';

export default function DashboardPage() {
    const userData = getUserData();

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
