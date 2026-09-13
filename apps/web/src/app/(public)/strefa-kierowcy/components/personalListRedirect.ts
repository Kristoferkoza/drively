import {
    MATERIAL_LIST_PARAM,
    parseDriverZoneMaterialList,
} from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneMaterialTabs';
import { createNextPathHref } from '@/lib/auth/next-path';
import { authRoutes, driverZoneRoutes } from '@/lib/routes';

/** A guest cannot have a personal list, and a dropped `lista` param told an expired session nothing. */
export const personalListLoginRedirectHref = ({
    viewer,
    isMaterialCatalogue,
    requestedList,
}: {
    viewer: unknown;
    isMaterialCatalogue: boolean;
    requestedList: unknown;
}): string | null => {
    if (viewer || !isMaterialCatalogue) return null;
    if (parseDriverZoneMaterialList(requestedList) === 'all') return null;

    const nextPath = `${driverZoneRoutes.educationalMaterials.format()}?${new URLSearchParams(
        { [MATERIAL_LIST_PARAM]: String(requestedList) },
    ).toString()}`;
    return createNextPathHref(authRoutes.login.format(), nextPath);
};
