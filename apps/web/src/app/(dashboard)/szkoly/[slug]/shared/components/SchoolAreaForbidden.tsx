import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { describeAreaDenial, type DeniedRequirement } from '../lib/areaDenial';

/**
 * A whole panel page the membership's role does not cover (L26-DS-04).
 *
 * Reaching for `notFound()` here was the shortcut that made "you may not" and
 * "there is nothing at this address" the same screen: an instructor opening the
 * training register got the generic 404, learning neither that the register
 * exists nor whom to ask. Sections of the school panel are not secret, the
 * roles are, so the page says which one is missing and where to go back to.
 *
 * The wording is not a prop. Pages used to pass their own `title` and
 * `description`, and the three that did described the same missing permission
 * three different ways, all three naming a switch („Kursanci: zarządzanie") that
 * does not exist on the screen where the owner grants it. `denied` names the
 * requirement and `areaDenial` owns the sentence.
 */
export const SchoolAreaForbidden = ({
    schoolSlug,
    denied,
}: {
    schoolSlug: string;
    denied: DeniedRequirement;
}) => {
    const { title, description } = describeAreaDenial(denied);

    return (
        <ForbiddenState
            title={title}
            description={description}
            titleAs="h2"
            action={
                <EmptyStateAction
                    href={schoolRoutes.dashboard.format({ schoolSlug })}
                >
                    Wróć do centrum szkoły
                </EmptyStateAction>
            }
        />
    );
};
