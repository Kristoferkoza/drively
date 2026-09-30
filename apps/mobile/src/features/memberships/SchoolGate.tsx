import { type ReactNode } from 'react';
import { View } from 'react-native';

import { ShieldOff } from 'lucide-react-native';

import { Button, EmptyState, Spinner, Text } from '@/components/ui';
import {
    hasCapability,
    type CapabilityName,
} from '@/lib/permissions/capabilities';

import { useActiveSchool } from './ActiveSchoolProvider';
import { type SchoolMembership } from './api';
import { NO_SCHOOL_DESCRIPTION, deniedWithOwnerRequest } from './emptyStates';

export type SchoolAccess = {
    activeSchool: SchoolMembership | null;
    /** Non-null exactly when `allowed` is true, so no cast at the call site. */
    schoolUuid: string | undefined;
    allowed: boolean;
    status: ReturnType<typeof useActiveSchool>['status'];
    refetch: () => void;
};

// A hook rather than only a wrapper, because `useQuery` needs `enabled` before
// anything renders. Hiding a screen is not authorization: the backend re-guards
// every read, and this only decides what to show.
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

// Also the work hub's answer, so a staff member with no school reads one sentence.
export function NoSchoolState() {
    return (
        <EmptyState
            icon={ShieldOff}
            title="Brak szkoły"
            description={NO_SCHOOL_DESCRIPTION}
        />
    );
}

// The four answers that come before a school screen has data of its own. "No
// permission" is deliberately not an empty state: an empty list says the school
// has nothing, which is a different sentence from "this is not yours".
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
        return <Spinner label="Wczytuję dane szkoły" />;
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

    if (!access.activeSchool) return <NoSchoolState />;

    if (!access.allowed) {
        return (
            <EmptyState
                icon={ShieldOff}
                title="Brak dostępu"
                description={deniedWithOwnerRequest(deniedDescription)}
            />
        );
    }

    return children;
}
