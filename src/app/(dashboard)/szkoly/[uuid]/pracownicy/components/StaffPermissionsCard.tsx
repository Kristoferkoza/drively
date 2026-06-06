import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { PERMISSION_KEYS, getPermissionLabel } from '@/lib/work-permissions';
import { safeGet } from '@/utils/safeGet';

import type { StaffMemberDetails } from '../lib/schemas';

interface StaffPermissionsCardProps {
    permissions: StaffMemberDetails['permissions'];
}

export const StaffPermissionsCard = ({
    permissions,
}: StaffPermissionsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Role i uprawnienia</CardTitle>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
            {PERMISSION_KEYS.map((permission) =>
                safeGet(permissions, permission) ? (
                    <Badge key={permission}>
                        {getPermissionLabel(permission)}
                    </Badge>
                ) : null,
            )}
        </CardContent>
    </Card>
);
