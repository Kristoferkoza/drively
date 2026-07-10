import { Pressable, ScrollView } from 'react-native';

import { Text } from '@/components/ui';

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
            {categories.map((category) => {
                const isActive = category.code === value;
                return (
                    <Pressable
                        key={category.code}
                        onPress={() => onChange(category.code)}
                        accessibilityRole="button"
                        accessibilityLabel={category.name}
                        accessibilityState={{ selected: isActive }}
                        className={`rounded-full border px-4 py-2 ${
                            isActive
                                ? 'border-primary bg-primary'
                                : 'border-border bg-muted'
                        }`}
                    >
                        <Text
                            weight="bold"
                            className={`text-sm ${
                                isActive
                                    ? 'text-primary-foreground'
                                    : 'text-foreground'
                            }`}
                        >
                            {category.code}
                        </Text>
                    </Pressable>
                );
            })}
        </ScrollView>
    );
}
