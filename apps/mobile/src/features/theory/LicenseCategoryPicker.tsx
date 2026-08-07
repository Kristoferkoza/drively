import { ScrollView } from 'react-native';

import { Chip } from '@/components/ui';

import { type LicenseCategory } from './api';

// Horizontal pills that scope every theory screen to a driving-license category
// (mirrors the web TheoryLicenseCategorySelect). Hidden when there's only one
// option so a single-category account isn't shown a pointless control.
export function LicenseCategoryPicker({
    categories,
    value,
    onChange,
}: {
    categories: LicenseCategory[];
    value: string;
    onChange: (code: string) => void;
}) {
    if (categories.length <= 1) return null;
    return (
        <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2 pr-6"
        >
            {categories.map((category) => (
                <Chip
                    key={category.code}
                    label={category.code}
                    accessibilityLabel={category.name}
                    selected={category.code === value}
                    onPress={() => onChange(category.code)}
                />
            ))}
        </ScrollView>
    );
}
