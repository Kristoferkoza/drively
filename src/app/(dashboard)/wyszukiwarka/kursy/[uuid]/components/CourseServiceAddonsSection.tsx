import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SelectedCourseServiceAddon } from '../lib/course-service-addon-selection';
import type { CourseServiceAddon } from '../lib/schemas';
import { CourseServiceAddonCard } from './CourseServiceAddonCard';

export const CourseServiceAddonsSection = ({
    addons,
    selectedAddons,
    onChangeAddonQuantity,
}: {
    addons: CourseServiceAddon[];
    selectedAddons: SelectedCourseServiceAddon[];
    onChangeAddonQuantity: (uuid: string, quantity: number) => void;
}) => {
    if (addons.length === 0) return null;

    const selectedQuantities = new Map(
        selectedAddons.map((selectedAddon) => [
            selectedAddon.uuid,
            selectedAddon.quantity,
        ]),
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Usługi dodatkowe do kursu</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {addons.map((addon) => (
                    <CourseServiceAddonCard
                        key={addon.uuid}
                        addon={addon}
                        quantity={selectedQuantities.get(addon.uuid) ?? 0}
                        onChangeQuantity={(quantity) =>
                            onChangeAddonQuantity(addon.uuid, quantity)
                        }
                    />
                ))}
            </CardContent>
        </Card>
    );
};
