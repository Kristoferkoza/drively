import { DriverZoneSection } from '../../components/DriverZoneSection';
import type { DriverZonePostsResponse } from '../../lib/schemas';
import { getDriverZoneSectionByKind } from '../../lib/utils';

interface CareerFeaturedSectionsProps {
    careerMaterials: DriverZonePostsResponse;
    entryJobOffers: DriverZonePostsResponse;
}

export const CareerFeaturedSections = ({
    careerMaterials,
    entryJobOffers,
}: CareerFeaturedSectionsProps) => (
    <section className="grid gap-6 xl:grid-cols-2">
        <DriverZoneSection
            section={getDriverZoneSectionByKind('EDUCATIONAL_MATERIAL')}
            posts={careerMaterials.items}
            showHeader={false}
            emptyTitle="Brak materiałów kariery"
            emptyDescription="Materiały oznaczone tagiem kariery pojawią się tutaj po publikacji."
        />
        <DriverZoneSection
            section={getDriverZoneSectionByKind('JOB_OFFER')}
            posts={entryJobOffers.items}
            showHeader={false}
            emptyTitle="Brak ofert wejściowych"
            emptyDescription="Oferty bez wymaganego doświadczenia pojawią się tutaj po publikacji."
        />
    </section>
);
