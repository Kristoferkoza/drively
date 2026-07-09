'use client';

import { PlusIcon } from 'lucide-react';

import { EmptyState, EmptyStateAction } from '@/components/EmptyState';
import { SchoolCodeInput } from '@/components/school-code/SchoolCodeInput';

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
                action={
                    <EmptyStateAction href="/szkoly" icon={PlusIcon}>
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

            <SchoolCodeInput />
        </div>
    );
};
