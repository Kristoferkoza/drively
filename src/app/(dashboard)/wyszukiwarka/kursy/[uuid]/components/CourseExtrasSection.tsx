import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseExtra } from '../lib/schemas';
import { CourseExtraCard } from './CourseExtraCard';

export const CourseExtrasSection = ({
    extras,
    selectedExtraUuids,
    onToggleExtra,
}: {
    extras: CourseExtra[];
    selectedExtraUuids: string[];
    onToggleExtra: (uuid: string) => void;
}) => {
    if (extras.length === 0) return null;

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
                        isSelected={selectedExtraUuids.includes(extra.uuid)}
                        onToggle={() => onToggleExtra(extra.uuid)}
                    />
                ))}
            </CardContent>
        </Card>
    );
};
