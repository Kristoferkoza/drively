import { Badge, NavRow, Text } from '@/components/ui';
import { fullName } from '@/lib/fullName';
import { DATA_SCOPE_LABELS } from '@/lib/permissions/workPermissions';

import { type StaffMember } from './api';
import { STAFF_STATUS } from './status';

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
    const displayName = fullName(member, member.email);
    // The e-mail goes under the name only when there is a name above it.
    const hasName = fullName(member) !== '';

    return (
        <NavRow
            label={displayName}
            badge={
                member.membershipStatus !== 'active' && (
                    <Badge
                        variant={STAFF_STATUS[member.membershipStatus].variant}
                    >
                        {STAFF_STATUS[member.membershipStatus].label}
                    </Badge>
                )
            }
            description={DATA_SCOPE_LABELS[member.dataScope]}
            accessibilityLabel={`Pracownik ${displayName}`}
            onPress={onPress}
            first={first}
            last={last}
            className="bg-card"
        >
            {hasName ? (
                <Text className="text-caption text-muted-foreground">
                    {member.email}
                </Text>
            ) : null}
        </NavRow>
    );
}
