import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import type { DriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import type { DriverZoneSectionDefinition } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

interface FormalityContentSectionsProps {
    materialSection: DriverZoneSectionDefinition;
    legalSection: DriverZoneSectionDefinition;
    formalChecklists: DriverZonePost[];
    pkkUpdates: DriverZonePost[];
    resultUpdates: DriverZonePost[];
    showPersonalActions?: boolean;
}

export const FormalityContentSections = ({
    materialSection,
    legalSection,
    formalChecklists,
    pkkUpdates,
    resultUpdates,
    showPersonalActions,
}: FormalityContentSectionsProps) => (
    <>
        <DriverZoneSection
            showPersonalActions={showPersonalActions}
            section={materialSection}
            posts={formalChecklists}
            showHeader={false}
            emptyTitle="Brak checklist formalnych"
            emptyDescription="Po dodaniu checklist dotyczących dokumentów i terminów pojawią się tutaj jako szybkie listy kontrolne."
        />

        <section className="grid gap-6 xl:grid-cols-2">
            <DriverZoneSection
                showPersonalActions={showPersonalActions}
                section={legalSection}
                posts={pkkUpdates}
                showHeader={false}
                emptyTitle="Brak wpisów o PKK"
                emptyDescription="Wpisy oznaczone tagiem PKK pomogą kursantom zacząć kurs bez chaosu dokumentowego."
            />
            <DriverZoneSection
                showPersonalActions={showPersonalActions}
                section={legalSection}
                posts={resultUpdates}
                showHeader={false}
                emptyTitle="Brak wpisów po wyniku egzaminu"
                emptyDescription="Po dodaniu wpisów o ponownym terminie albo odbiorze dokumentu pojawią się tutaj."
            />
        </section>
    </>
);
