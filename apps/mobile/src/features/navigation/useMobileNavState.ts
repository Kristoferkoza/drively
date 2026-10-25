import { useQuery } from '@tanstack/react-query';

import { useActiveSchool } from '@/features/memberships/ActiveSchoolProvider';
import { fetchNotifications } from '@/features/notifications/api';
import { keys } from '@/lib/query/keys';

import { type MobileNavState } from './tabs';

// The bar and the "Więcej" screen split one registry, so they read one state.
export function useMobileNavState(): MobileNavState {
    const { status, activeSchool } = useActiveSchool();

    // Same query key as the notifications screen's default filter, so the badge
    // shares that cache instead of firing a request of its own, and refreshes
    // when marking one read invalidates it.
    const notifications = useQuery({
        queryKey: keys.notifications.list('all'),
        queryFn: () => fetchNotifications('all'),
    });

    return {
        isStaff: status === 'ready' && !!activeSchool,
        unreadNotifications: notifications.data?.unreadCount ?? 0,
    };
}
