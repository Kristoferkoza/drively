import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import type { DriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import type { DriverZoneSectionDefinition } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

interface FormalityContentSectionsProps {
    materialSection: DriverZoneSectionDefinition;
    legalSection: DriverZoneSectionDefinition;
    formalChecklists: DriverZonePost[];
    pkkUpdates: DriverZonePost[];
    resultUpdates: DriverZonePost[];
}

export const FormalityContentSections = ({
    materialSection,
    legalSection,
    formalChecklists,
    pkkUpdates,
    resultUpdates,
}: FormalityContentSectionsProps) => (
    <>
        <DriverZoneSection
            section={materialSection}
            posts={formalChecklists}
            showHeader={false}
            emptyTitle="Brak checklist formalnych"
            emptyDescription="Po dodaniu checklist dotyczących dokumentów i terminów pojawią się tutaj jako szybkie listy kontrolne."
        />

        {/* One grid, not two side by side. Both feeds hide their header and
            render the same card, so the split was invisible to a reader while
            being very visible as a hole: the shorter feed still reserved its
            second column, so three articles came out as four columns with a
            gap in the middle of the row. Fetching stays split, because the two
            tags are what keeps the mix balanced. */}
        <DriverZoneSection
            section={legalSection}
            posts={[...pkkUpdates, ...resultUpdates]}
            showHeader={false}
            emptyTitle="Brak aktualności prawnych"
            emptyDescription="Wpisy o PKK oraz o krokach po wyniku egzaminu pojawią się tutaj, gdy trafią do Strefy kierowcy."
        />
    </>
);
