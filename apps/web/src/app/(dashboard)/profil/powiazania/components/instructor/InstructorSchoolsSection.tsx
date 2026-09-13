'use client';

import { PlusIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

import { schoolRoutes } from '@/lib/routes';

import type {
    InstructorAffiliation,
    PendingJoinRequest,
} from '../../lib/schemas';
import { PendingJoinRequestCard } from './PendingJoinRequestCard';
import { SchoolCard } from './SchoolCard';

interface InstructorSchoolsSectionProps {
    schools: InstructorAffiliation[];
    pendingJoinRequests: PendingJoinRequest[];
}

export const InstructorSchoolsSection = ({
    schools,
    pendingJoinRequests,
}: InstructorSchoolsSectionProps) => {
    // A pending request is not the same state as "never asked" -
    // the candidate needs to see it is still waiting on the school, not the
    // empty state that tells them to start over.
    if (schools.length === 0 && pendingJoinRequests.length === 0) {
        return (
            <EmptyState
                title="Brak współprac"
                description="Nie masz aktywnych współprac ze szkołami."
                action={
                    <EmptyStateAction
                        href={schoolRoutes.list.format()}
                        icon={PlusIcon}
                    >
                        Dodaj szkołę
                    </EmptyStateAction>
                }
            />
        );
    }

    return (
        <div className="space-y-3">
            {schools.map((school) => (
                <SchoolCard key={school.uuid} school={school} />
            ))}

            {pendingJoinRequests.map((request) => (
                <PendingJoinRequestCard key={request.uuid} request={request} />
            ))}

            <SchoolCodeInput />
        </div>
    );
};
