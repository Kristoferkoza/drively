import { View } from 'react-native';

import { ChevronLeft, ChevronRight } from 'lucide-react-native';

import { IconButton, Text } from '@/components/ui';

export function MonthSwitch({
    label,
    onPrevious,
    onNext,
}: {
    label: string;
    onPrevious: () => void;
    onNext: () => void;
}) {
    return (
        <View className="flex-row items-center justify-between">
            <IconButton
                label="Poprzedni miesiąc"
                icon={ChevronLeft}
                onPress={onPrevious}
            />
            <View className="flex-1 items-center">
                <Text weight="bold">{label}</Text>
            </View>
            <IconButton
                label="Następny miesiąc"
                icon={ChevronRight}
                onPress={onNext}
            />
        </View>
    );
}
