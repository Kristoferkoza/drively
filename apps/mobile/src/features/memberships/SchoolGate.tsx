import { type ReactNode } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ShieldOff } from 'lucide-react-native';

import { Button, EmptyState, Text } from '@/components/ui';
import {
    hasCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';

import { useActiveSchool } from './ActiveSchoolProvider';
import { type SchoolMembership } from './api';

export type SchoolAccess = {
    activeSchool: SchoolMembership | null;
    /** Non-null exactly when `allowed` is true, so no cast at the call site. */
    schoolUuid: string | undefined;
    allowed: boolean;
    status: ReturnType<typeof useActiveSchool>['status'];
    refetch: () => void;
};

/**
 * Whether this membership may open a school screen, in a shape a query can use.
 *
 * It has to be a hook rather than only a wrapper component: `useQuery` needs
 * `enabled` before anything renders, and a component cannot hand a value to a
 * hook above it. `<SchoolGate>` then renders the four states from the same
 * answer, so the check and what the user sees can never disagree.
 *
 * Hiding a screen is not authorization - the backend re-guards every read.
 * This decides what to show, not what is permitted.
 */
export function useSchoolAccess(capability: CapabilityName): SchoolAccess {
    const { status, activeSchool, refetch } = useActiveSchool();
    const allowed =
        !!activeSchool && hasCapability(activeSchool.capabilities, capability);

    return {
        activeSchool,
        schoolUuid: allowed ? activeSchool.uuid : undefined,
        allowed,
        status,
        refetch,
    };
}

/**
 * The four answers that come before a school screen has any data of its own:
 * the memberships are still loading, they failed, this user works nowhere, or
 * they work somewhere but not on this.
 *
 * "No permission" is deliberately not an empty state - an empty list says the
 * school has nothing, which is a different sentence from "this is not yours".
 */
export function SchoolGate({
    access,
    deniedDescription,
    children,
}: {
    access: SchoolAccess;
    /** What this particular screen is; ends up in "Nie masz uprawnień do …". */
    deniedDescription: string;
    children: ReactNode;
}) {
    if (access.status === 'loading') {
        return (
            <View className="items-center py-10">
                <ActivityIndicator />
            </View>
        );
    }

    if (access.status === 'error') {
        return (
            <View className="gap-3">
                <Text className="text-destructive">
                    Nie udało się wczytać danych szkoły.
                </Text>
                <Button variant="outline" size="sm" onPress={access.refetch}>
                    Spróbuj ponownie
                </Button>
            </View>
        );
    }

    if (!access.activeSchool) {
        return (
            <EmptyState
                icon={ShieldOff}
                title="Brak szkoły"
                description="Nie pracujesz obecnie w żadnej szkole."
            />
        );
    }

    if (!access.allowed) {
        return (
            <EmptyState
                icon={ShieldOff}
                title="Brak dostępu"
                description={deniedDescription}
            />
        );
    }

    return children;
}
