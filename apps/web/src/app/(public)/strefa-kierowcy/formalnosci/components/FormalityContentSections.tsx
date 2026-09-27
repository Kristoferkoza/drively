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

        {/* One grid, not two side by side: a shorter feed still reserved its second column and
            left a gap mid-row. Fetching stays split, because the two tags keep the mix balanced. */}
        <DriverZoneSection
            section={legalSection}
            posts={[...pkkUpdates, ...resultUpdates]}
            showHeader={false}
            emptyTitle="Brak aktualności prawnych"
            emptyDescription="Wpisy o PKK oraz o krokach po wyniku egzaminu pojawią się tutaj, gdy trafią do Strefy kierowcy."
        />
    </>
);
