import { EmptyStateAction } from '@/components/EmptyState';
import { ForbiddenState } from '@/components/ForbiddenState';

import { schoolRoutes } from '@/lib/routes';

import { describeAreaDenial, type DeniedRequirement } from '../lib/areaDenial';

// A whole panel page the membership's role does not cover. Reaching for
// `notFound()` made "you may not" and "there is nothing here" the same screen,
// so an instructor learned neither that the section exists nor whom to ask. The
// wording is not a prop: three pages described the same missing permission three
// different ways, so `denied` names it and `areaDenial` owns the sentence.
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
