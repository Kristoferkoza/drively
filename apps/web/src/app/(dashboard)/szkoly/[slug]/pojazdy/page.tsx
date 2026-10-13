import { privatePageMetadata } from '@/lib/seo/metadata';

import { VehiclesList } from './components/VehiclesList';
import { renderVehiclesPage } from './lib/render-vehicles-page';
import { getOpenVehicleUuid } from './lib/searchParams';

export const metadata = privatePageMetadata(
    'Pojazdy szkoły',
    'Zarządzaj flotą pojazdów szkoleniowych, ich dostępnością i stanem obsługi.',
);

export default renderVehiclesPage(
    ({
        schoolSlug,
        vehicles,
        categories,
        branchChoices,
        canManageVehicles,
        searchParams,
    }) => (
        <VehiclesList
            schoolSlug={schoolSlug}
            vehicles={vehicles}
            canManageVehicles={canManageVehicles}
            categories={categories}
            branchChoices={branchChoices}
            openVehicleUuid={getOpenVehicleUuid(searchParams.pojazd, vehicles)}
        />
    ),
    { addVehicle: true },
);
