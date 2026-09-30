import { privatePageMetadata } from '@/lib/seo/metadata';

import { VehicleAvailabilityPanel } from '../components/VehicleAvailabilityPanel';
import { renderVehiclesPage } from '../lib/render-vehicles-page';

export const metadata = privatePageMetadata(
    'Dostępność pojazdów',
    'Planuj dostępność pojazdów szkoleniowych i unikaj konfliktów w grafiku.',
);

export default renderVehiclesPage(({ vehicles }) => (
    <VehicleAvailabilityPanel vehicles={vehicles} />
));
