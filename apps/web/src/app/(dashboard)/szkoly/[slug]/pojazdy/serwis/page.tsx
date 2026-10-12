import { privatePageMetadata } from '@/lib/seo/metadata';

import { VehicleServicePanel } from '../components/VehicleServicePanel';
import { renderVehiclesPage } from '../lib/render-vehicles-page';

export const metadata = privatePageMetadata(
    'Serwis pojazdów',
    'Pilnuj przeglądów, napraw i prac serwisowych pojazdów szkoły jazdy.',
);

export default renderVehiclesPage(
    ({ schoolSlug, vehicles, canManageVehicles }) => (
        <VehicleServicePanel
            schoolSlug={schoolSlug}
            vehicles={vehicles}
            canManageVehicles={canManageVehicles}
        />
    ),
);
