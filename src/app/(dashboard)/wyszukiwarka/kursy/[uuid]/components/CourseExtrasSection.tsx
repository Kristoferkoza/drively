import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SelectedCourseExtra } from '../lib/course-extra-selection';
import type { CourseExtra } from '../lib/schemas';
import { CourseExtraCard } from './CourseExtraCard';

export const CourseExtrasSection = ({
    extras,
    selectedExtras,
    onChangeExtraQuantity,
}: {
    extras: CourseExtra[];
    selectedExtras: SelectedCourseExtra[];
    onChangeExtraQuantity: (uuid: string, quantity: number) => void;
}) => {
    if (extras.length === 0) return null;

    const selectedQuantities = new Map(
        selectedExtras.map((selectedExtra) => [
            selectedExtra.uuid,
            selectedExtra.quantity,
        ]),
    );

    return (
        <Card>
            <CardHeader>
                <CardTitle>Dodatki (opcjonalne)</CardTitle>
            </CardHeader>

            <CardContent className="space-y-3">
                {extras.map((extra) => (
                    <CourseExtraCard
                        key={extra.uuid}
                        extra={extra}
                        quantity={selectedQuantities.get(extra.uuid) ?? 0}
                        onChangeQuantity={(quantity) =>
                            onChangeExtraQuantity(extra.uuid, quantity)
                        }
                    />
                ))}
            </CardContent>
        </Card>
    );
};
