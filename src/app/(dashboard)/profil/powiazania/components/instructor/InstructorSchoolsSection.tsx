'use client';

import { EmptyState } from '@/components/EmptyState';

import type { InstructorAffiliation } from '../../lib/schemas';
import { SchoolCard } from './SchoolCard';

interface InstructorSchoolsSectionProps {
    schools: InstructorAffiliation[];
}

export const InstructorSchoolsSection = ({
    schools,
}: InstructorSchoolsSectionProps) => {
    if (schools.length === 0) {
        return (
            <EmptyState
                title="Brak współprac"
                description="Nie masz aktywnych współprac ze szkołami."
                buttonText="Odśwież" // TODO: Add redirect for entering school code
                onButtonClick={() => window.location.reload()}
            />
        );
    }

    return (
        <div className="space-y-3">
            {schools.map((school) => (
                <SchoolCard key={school.uuid} school={school} />
            ))}
        </div>
    );
};
