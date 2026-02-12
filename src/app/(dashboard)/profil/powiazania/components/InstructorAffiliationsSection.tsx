'use client';

import type { InstructorAffiliation } from '../lib/schemas';
import { InstructorAffiliationCard } from './InstructorAffiliationCard';
import { SectionHeader } from './SectionHeader';

interface InstructorAffiliationsSectionProps {
    affiliations: InstructorAffiliation[];
}

export const InstructorAffiliationsSection = ({
    affiliations,
}: InstructorAffiliationsSectionProps) => {
    const hasAffiliations = affiliations.length > 0;
    if (!hasAffiliations) return null;

    return (
        <div className="space-y-3">
            <SectionHeader
                title="Uprawnienia w szkołach"
                description="Widoczność i możliwości w ramach współpracy (kategorie i uprawnienia)"
            />

            <div className="space-y-3">
                {affiliations.map((aff) => (
                    <InstructorAffiliationCard
                        key={aff.uuid}
                        affiliation={aff}
                    />
                ))}
            </div>
        </div>
    );
};
