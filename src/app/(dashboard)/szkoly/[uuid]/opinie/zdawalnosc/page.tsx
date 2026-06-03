import { PassRateSummaryCards } from '../components/PassRateSummaryCards';
import { PracticalExamAttemptsSection } from '../components/PracticalExamAttemptsSection';
import { getSchoolPracticalExamAttempts } from '../lib/api';

export default async function PassRatePage({
    params,
}: {
    params: Promise<{ uuid: string }>;
}) {
    const { uuid } = await params;
    const practicalExamAttempts = await getSchoolPracticalExamAttempts(uuid);

    return (
        <div className="space-y-6">
            <PassRateSummaryCards summary={practicalExamAttempts.summary} />
            <PracticalExamAttemptsSection
                attempts={practicalExamAttempts.items}
                summary={practicalExamAttempts.summary}
            />
        </div>
    );
}
