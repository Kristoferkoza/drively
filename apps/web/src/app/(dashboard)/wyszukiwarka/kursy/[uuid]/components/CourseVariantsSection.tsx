import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { CourseVariant } from '../lib/schemas';
import { CourseVariantCard } from './CourseVariantCard';

interface CourseVariantsSectionProps {
    selectedVariantUuid: string | null;
    variants: CourseVariant[];
    onSelectVariant: (uuid: string) => void;
}

export const CourseVariantsSection = ({
    selectedVariantUuid,
    variants,
    onSelectVariant,
}: CourseVariantsSectionProps) => {
    if (variants.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Wybierz wariant kursu</CardTitle>
            </CardHeader>

            <CardContent className="grid gap-3 sm:grid-cols-2">
                {variants.map((variant) => (
                    <CourseVariantCard
                        key={variant.uuid}
                        variant={variant}
                        isSelected={variant.uuid === selectedVariantUuid}
                        onSelect={() => onSelectVariant(variant.uuid)}
                    />
                ))}
            </CardContent>
        </Card>
    );
};
