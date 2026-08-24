import {
    MATERIAL_LIST_PARAM,
    parseDriverZoneMaterialList,
} from '@/app/(dashboard)/strefa-kierowcy/components/DriverZoneMaterialTabs';
import { createNextPathHref } from '@/lib/auth/next-path';
import { driverZoneRoutes } from '@/lib/routes';

/**
 * QA-DESIGN-053: a guest cannot have a saved/completed list, so the `lista`
 * param used to be silently dropped and the full catalogue rendered instead,
 * with nothing telling a reader with an expired session that this is not the
 * list they had. Returns the login href to send them to, or null when
 * nothing needs to redirect.
 */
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
    return createNextPathHref('/logowanie', nextPath);
};
