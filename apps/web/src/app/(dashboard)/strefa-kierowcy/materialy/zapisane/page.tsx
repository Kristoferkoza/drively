import { permanentRedirect } from 'next/navigation';

import { driverZoneRoutes } from '@/lib/routes';

/** The personal lists became tabs on the catalogue, where the marking happens. */
const MovedMaterialsPage = () => {
    permanentRedirect(
        `${driverZoneRoutes.educationalMaterials.format()}?lista=zapisane`,
    );
};

export default MovedMaterialsPage;
