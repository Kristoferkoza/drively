import type { Metadata } from 'next';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Heading } from '@/components/Heading';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

import { PendingJoinRequestCard } from './components/PendingJoinRequestCard';
import { WorkSchoolCard } from './components/WorkSchoolCard';
import { getPendingJoinRequests, getSchoolMemberships } from './lib/api';
import { JOIN_REQUESTS_ANCHOR } from './lib/constants';

export const metadata: Metadata = {
    title: 'Wybór szkoły',
    description: 'Wybierz szkołę, aby przejść do odpowiedniego panelu pracy.',
};

const SchoolsPickerPage = async () => {
    const [schoolMemberships, pendingJoinRequests] = await Promise.all([
        getSchoolMemberships(),
        getPendingJoinRequests(),
    ]);

    return (
        <div className="space-y-6">
            <DashboardHeader title="Praca" description="Wybierz szkołę" />

            {schoolMemberships.length > 0 && (
                <ul className="space-y-3">
                    {schoolMemberships.map((membership) => (
                        <WorkSchoolCard
                            key={membership.uuid}
                            membership={membership}
                        />
                    ))}
                </ul>
            )}

            {pendingJoinRequests.length > 0 && (
                <section
                    id={JOIN_REQUESTS_ANCHOR}
                    className="scroll-mt-24 space-y-3"
                >
                    <Heading level={2}>Prośby o dołączenie</Heading>
                    <ul className="space-y-3">
                        {pendingJoinRequests.map((request) => (
                            <PendingJoinRequestCard
                                key={request.uuid}
                                request={request}
                            />
                        ))}
                    </ul>
                </section>
            )}

            <SchoolCodeInput />
        </div>
    );
};

export default SchoolsPickerPage;
