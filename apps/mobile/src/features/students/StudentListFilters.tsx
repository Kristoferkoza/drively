import { ScrollView, View } from 'react-native';

import { Search } from 'lucide-react-native';

import { Chip, Input } from '@/components/ui';

import type { StudentListFilters as Filters } from './api';

type StatusOption = { value: Filters['status']; label: string };

// The three states a course can be in, plus "everyone". Anything narrower is a
// desk question; these are the ones asked while standing next to a car.
const STATUS_OPTIONS: StatusOption[] = [
    { value: undefined, label: 'Wszyscy' },
    { value: 'ACTIVE', label: 'Aktywni' },
    { value: 'SUSPENDED', label: 'Zawieszeni' },
    { value: 'INACTIVE', label: 'Nieaktywni' },
];

/**
 * Narrowing the roster on a phone (L26-MOB-C01).
 *
 * A school with ninety learners is a wall of names on a small screen, and an
 * instructor looking for one of them is usually holding a phone in one hand.
 * Both controls send the question to the backend rather than filtering the
 * page that happens to be loaded: the list is capped at a hundred rows, so a
 * local filter would search the first hundred and quietly miss the rest.
 */
export function StudentListFilters({
    search,
    status,
    onSearchChange,
    onStatusChange,
}: {
    search: string;
    status: Filters['status'];
    onSearchChange: (value: string) => void;
    onStatusChange: (value: Filters['status']) => void;
}) {
    return (
        <View className="gap-3">
            <View className="flex-row items-center gap-2 rounded-md border border-border bg-card px-3">
                <Search size={18} className="text-muted-foreground" />
                <Input
                    className="flex-1 border-0 bg-transparent px-0"
                    placeholder="Szukaj: imię, e-mail, telefon"
                    autoCapitalize="none"
                    autoCorrect={false}
                    value={search}
                    onChangeText={onSearchChange}
                    accessibilityLabel="Szukaj kursanta"
                />
            </View>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2"
            >
                {STATUS_OPTIONS.map((option) => (
                    <Chip
                        key={option.label}
                        label={option.label}
                        selected={option.value === status}
                        onPress={() => onStatusChange(option.value)}
                    />
                ))}
            </ScrollView>
        </View>
    );
}
