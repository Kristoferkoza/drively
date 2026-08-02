import { DriverZoneSection } from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneSection';
import type { DriverZonePost } from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';
import type { DriverZoneSectionDefinition } from '@/app/(dashboard)/strefa-kierowcy/lib/utils';

interface ExamMaterialsSectionsProps {
    materialSection: DriverZoneSectionDefinition;
    checklistMaterials: DriverZonePost[];
    theoryMaterials: DriverZonePost[];
    practicalMaterials: DriverZonePost[];
    showPersonalActions?: boolean;
}

export const ExamMaterialsSections = ({
    materialSection,
    checklistMaterials,
    theoryMaterials,
    practicalMaterials,
    showPersonalActions,
}: ExamMaterialsSectionsProps) => (
    <>
        <DriverZoneSection
            showPersonalActions={showPersonalActions}
            section={materialSection}
            posts={checklistMaterials}
            showHeader={false}
            emptyTitle="Brak checklist egzaminacyjnych"
            emptyDescription="Checklisty przed teorią i praktyką pojawią się tutaj po publikacji przez zespół Drively."
        />

        <section className="grid gap-6 xl:grid-cols-2">
            <DriverZoneSection
                showPersonalActions={showPersonalActions}
                section={materialSection}
                posts={theoryMaterials}
                showHeader={false}
                emptyTitle="Brak materiałów do teorii"
                emptyDescription="Materiały z kategorią egzaminu teoretycznego pojawią się tutaj po publikacji."
            />
            <DriverZoneSection
                showPersonalActions={showPersonalActions}
                section={materialSection}
                posts={practicalMaterials}
                showHeader={false}
                emptyTitle="Brak materiałów do praktyki"
                emptyDescription="Materiały z kategorią egzaminu praktycznego pojawią się tutaj po publikacji."
            />
        </section>
    </>
);
