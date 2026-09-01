import { Pressable, View } from 'react-native';

import { ChevronRight } from 'lucide-react-native';

import { Badge, Text } from '@/components/ui';
import { cn } from '@/lib/cn';
import { DATA_SCOPE_LABELS } from '@/lib/permissions/workPermissions';
import { useThemeColors } from '@/theme/useThemeColors';

import { type StaffMember } from './api';

/**
 * One staff member in the roster: name (falling back to the e-mail), what they
 * can see, and their e-mail. With a handler the row opens the profile, where
 * the papers and the access live.
 *
 * This used to be a card with an "Aktywny" badge. Nearly every member of a
 * working school is active, so the badge marked the rule and the roster read as
 * a column of identical chips (DESIGN.md §5). Only a member who is not active
 * is marked now, which is the one the reader is looking for.
 */
export function StaffRow({
    member,
    onPress,
    first = false,
    last = false,
}: {
    member: StaffMember;
    onPress?: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const colors = useThemeColors();
    const fullName = [member.firstName, member.lastName]
        .filter(Boolean)
        .join(' ');
    const displayName = fullName || member.email;
    const isActive = member.status === 'ACTIVE';

    const body = (
        <>
            <View className="flex-1 gap-0.5">
                <View className="flex-row items-center gap-2">
                    <Text weight="bold" className="shrink">
                        {displayName}
                    </Text>
                    {/* Parity with web lib/status/staff.ts: inactive reads as
                        the secondary tone. */}
                    {!isActive && <Badge variant="secondary">Nieaktywny</Badge>}
                </View>

                <Text className="text-dense text-muted-foreground">
                    {DATA_SCOPE_LABELS[member.dataScope]}
                </Text>

                {fullName && (
                    <Text className="text-caption text-muted-foreground">
                        {member.email}
                    </Text>
                )}
            </View>

            {onPress && (
                <ChevronRight size={20} color={colors['muted-foreground']} />
            )}
        </>
    );

    const className = cn(
        'flex-row items-center gap-3 border-b border-border bg-card px-5 py-3',
        first && 'border-t',
        last && 'border-b-0',
    );

    // Without a handler the row stays a row: one that looks tappable and is not
    // is worse than a plain one.
    if (!onPress) {
        return (
            <View className={className} accessible>
                {body}
            </View>
        );
    }

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Pracownik ${displayName}`}
            onPress={onPress}
            className={cn(className, 'active:bg-muted')}
        >
            {body}
        </Pressable>
    );
}
