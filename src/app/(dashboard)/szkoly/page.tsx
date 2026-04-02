import { notFound, redirect } from 'next/navigation';

import { Briefcase } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { WorkSchoolCard } from './components/WorkSchoolCard';
import { mockSchoolMemberships } from './lib/mock';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

export default function SchoolsPickerPage() {
    const schoolMemberships = mockSchoolMemberships;

    if (schoolMemberships.length === 1) {
        redirect(`/szkoly/${schoolMemberships[0].uuid}`);
    }

    if (schoolMemberships.length === 0) {
        notFound();
    }

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Briefcase}
                title="Praca"
                description="Wybierz szkołę"
            />

            <ul className="space-y-3">
                {schoolMemberships.map((membership) => (
                    <WorkSchoolCard
                        key={membership.uuid}
                        membership={membership}
                    />
                ))}
            </ul>

            <SchoolCodeInput />
        </div>
    );
}
