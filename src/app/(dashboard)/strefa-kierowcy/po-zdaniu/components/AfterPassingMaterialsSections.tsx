import { DriverZoneSection } from '../../components/DriverZoneSection';
import type { DriverZonePost } from '../../lib/schemas';
import type { DriverZoneSectionDefinition } from '../../lib/utils';

interface AfterPassingMaterialsSectionsProps {
    materialSection: DriverZoneSectionDefinition;
    firstCarMaterials: DriverZonePost[];
    maintenanceMaterials: DriverZonePost[];
    safetyMaterials: DriverZonePost[];
}

export const AfterPassingMaterialsSections = ({
    materialSection,
    firstCarMaterials,
    maintenanceMaterials,
    safetyMaterials,
}: AfterPassingMaterialsSectionsProps) => (
    <>
        <section className="grid gap-6 xl:grid-cols-2">
            <DriverZoneSection
                section={materialSection}
                posts={firstCarMaterials}
                showHeader={false}
                emptyTitle="Brak materiałów o pierwszym aucie"
                emptyDescription="Poradniki o zakupie, kosztach i historii auta pojawią się tutaj po publikacji."
            />
            <DriverZoneSection
                section={materialSection}
                posts={maintenanceMaterials}
                showHeader={false}
                emptyTitle="Brak materiałów o eksploatacji"
                emptyDescription="Checklisty płynów, opon, świateł i kontrolek pojawią się tutaj po publikacji."
            />
        </section>

        <DriverZoneSection
            section={materialSection}
            posts={safetyMaterials}
            showHeader={false}
            emptyTitle="Brak materiałów o bezpiecznej jeździe"
            emptyDescription="Treści o jeździe nocą, w deszczu i poza miastem pojawią się tutaj po publikacji."
        />
    </>
);
