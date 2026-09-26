import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getInstructorProposalLead } from '@/app/(dashboard)/moje-kursy/lib/instructor-proposal';
import type { InstructorAssignmentProposal } from '@/app/(dashboard)/moje-kursy/lib/schemas';

const proposal = (
    overrides: Partial<InstructorAssignmentProposal>,
): InstructorAssignmentProposal =>
    ({
        reason: 'NO_AVAILABILITY',
        previousAssignedInstructorName: '',
        previousPreferredInstructorName: null,
        ...overrides,
    }) as InstructorAssignmentProposal;

const cardSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/CourseInstructorProposalsCard.tsx',
    'utf8',
);

describe('instructor proposal lead', () => {
    it('says the reason about the current instructor, not the proposed one', () => {
        const lead = getInstructorProposalLead(
            proposal({ previousAssignedInstructorName: 'Jan Kowalski' }),
        );

        assert.equal(
            lead.text,
            'Obecny instruktor, Jan Kowalski, nie ma wolnych terminów, dlatego szkoła proponuje:',
        );
        assert.equal(lead.names, 'assigned');
    });

    it('names the instructor chosen at enrolment when nobody is assigned yet', () => {
        const lead = getInstructorProposalLead(
            proposal({
                reason: 'VACATION',
                previousPreferredInstructorName: 'Anna Nowak',
            }),
        );

        assert.match(
            lead.text,
            /^Instruktor wskazany przy zapisie, Anna Nowak, ma urlop/,
        );
        assert.equal(lead.names, 'preferred');
    });

    it('keeps the reason even with no earlier instructor to name', () => {
        const lead = getInstructorProposalLead(
            proposal({ reason: 'LONG_WAIT' }),
        );

        assert.match(lead.text, /skrócić oczekiwanie/);
        assert.equal(lead.names, null);
    });

    it('does not pin an organisational reason on the current instructor', () => {
        const lead = getInstructorProposalLead(
            proposal({
                reason: 'ORGANIZATION_CHANGE',
                previousAssignedInstructorName: 'Jan Kowalski',
            }),
        );

        assert.doesNotMatch(lead.text, /Jan Kowalski/);
        assert.equal(lead.names, null);
    });

    it('puts the lead above the proposed name and no reason label beneath it', () => {
        const leadAt = cardSource.indexOf('{lead.text}');
        const nameAt = cardSource.indexOf('{proposal.proposedInstructorName}');

        assert.ok(leadAt > 0 && leadAt < nameAt);
        assert.doesNotMatch(cardSource, /reasonLabel/);
    });
});
