import type { Metadata } from 'next';
import { notFound, redirect } from 'next/navigation';

import { Briefcase } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

import { WorkSchoolCard } from './components/WorkSchoolCard';
import { mockSchoolMemberships } from './lib/mock';

export const metadata: Metadata = {
    title: 'Wybór szkoły',
    description: 'Wybierz szkołę, aby przejść do odpowiedniego panelu pracy.',
    robots: {
        index: false,
        follow: false,
    },
};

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
