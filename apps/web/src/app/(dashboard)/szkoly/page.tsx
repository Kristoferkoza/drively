import type { Metadata } from 'next';

import { Briefcase } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

import { WorkSchoolCard } from './components/WorkSchoolCard';
import { getSchoolMemberships } from './lib/api';

export const metadata: Metadata = {
    title: 'Wybór szkoły',
    description: 'Wybierz szkołę, aby przejść do odpowiedniego panelu pracy.',
};

const SchoolsPickerPage = async () => {
    const schoolMemberships = await getSchoolMemberships();

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Briefcase}
                title="Praca"
                description="Wybierz szkołę"
            />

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

            <SchoolCodeInput />
        </div>
    );
};

export default SchoolsPickerPage;
