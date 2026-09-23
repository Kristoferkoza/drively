import { Badge, NavRow, Text } from '@/components/ui';
import { DATA_SCOPE_LABELS } from '@/lib/permissions/workPermissions';

import { type StaffMember } from './api';

// Only a member who is not active is marked: nearly every member of a working school
// is active, so a badge on each one marked the rule and turned the roster into a
// column of identical chips.
export function StaffRow({
    member,
    onPress,
    first = false,
    last = false,
}: {
    member: StaffMember;
    onPress: () => void;
    /** The row paints its own surface and rules: no Group wraps a list. */
    first?: boolean;
    last?: boolean;
}) {
    const fullName = [member.firstName, member.lastName]
        .filter(Boolean)
        .join(' ');
    const displayName = fullName || member.email;

    return (
        <NavRow
            label={displayName}
            // Parity with web lib/status/staff.ts: inactive reads as the
            // secondary tone.
            badge={
                !member.isActive && (
                    <Badge variant="secondary">Nieaktywny</Badge>
                )
            }
            description={DATA_SCOPE_LABELS[member.dataScope]}
            accessibilityLabel={`Pracownik ${displayName}`}
            onPress={onPress}
            first={first}
            last={last}
            className="bg-card"
        >
            {fullName ? (
                <Text className="text-caption text-muted-foreground">
                    {member.email}
                </Text>
            ) : null}
        </NavRow>
    );
}
