import { Pressable, View } from 'react-native';

import { Badge, Card, Text } from '@/components/ui';
import { DATA_SCOPE_LABELS } from '@/lib/permissions/workPermissions';

import { type StaffMember } from './api';

// One staff member in the list: name (falls back to email), position, e-mail and
// an active/inactive status badge. With a handler the row opens the profile,
// where the papers and the access live.
export function StaffCard({
    member,
    onPress,
}: {
    member: StaffMember;
    onPress?: () => void;
}) {
    const fullName = [member.firstName, member.lastName]
        .filter(Boolean)
        .join(' ');
    const displayName = fullName || member.email;
    const isActive = member.status === 'ACTIVE';

    const card = (
        <Card className="gap-2">
            <View className="flex-row items-start gap-2">
                <Text weight="bold" className="flex-1">
                    {displayName}
                </Text>
                {/* Parity with web lib/status/staff.ts: inactive reads as the secondary tone. */}
                <Badge variant={isActive ? 'success' : 'secondary'}>
                    {isActive ? 'Aktywny' : 'Nieaktywny'}
                </Badge>
            </View>

            <Text className="text-dense text-muted-foreground">
                {DATA_SCOPE_LABELS[member.dataScope]}
            </Text>

            {fullName && (
                <Text className="text-caption text-muted-foreground">
                    {member.email}
                </Text>
            )}
        </Card>
    );

    // Without a handler the card stays a card: a row that looks tappable and is
    // not is worse than a plain one.
    if (!onPress) return card;

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pracownik ${displayName}`}
            onPress={onPress}
            className="active:opacity-70"
        >
            {card}
        </Pressable>
    );
}
