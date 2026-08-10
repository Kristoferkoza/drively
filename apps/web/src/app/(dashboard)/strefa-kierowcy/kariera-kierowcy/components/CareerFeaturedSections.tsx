import { DriverZoneSection } from '../../components/DriverZoneSection';
import type { DriverZonePostsResponse } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';

interface CareerFeaturedSectionsProps {
    careerMaterials: DriverZonePostsResponse;
}

export const CareerFeaturedSections = ({
    careerMaterials,
}: CareerFeaturedSectionsProps) => (
    <section className="grid gap-6">
        <DriverZoneSection
            section={getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL')}
            posts={careerMaterials.items}
            showHeader={false}
            emptyTitle="Brak materiałów kariery"
            emptyDescription="Materiały oznaczone tagiem kariery pojawią się tutaj po publikacji."
        />
    </section>
);
