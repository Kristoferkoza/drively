'use client';

import { useMemo, useState } from 'react';

import { ChevronDown } from 'lucide-react';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import { MAX_VISIBLE_PERMISSIONS } from '../../lib/constants';

interface PermissionsListProps {
    permissions: string[];
}

export const PermissionsList = ({ permissions }: PermissionsListProps) => {
    const [expanded, setExpanded] = useState(false);

    const visible = useMemo(() => {
        return expanded
            ? permissions
            : permissions.slice(0, MAX_VISIBLE_PERMISSIONS);
    }, [expanded, permissions]);

    const hiddenCount = permissions.length - MAX_VISIBLE_PERMISSIONS;

    return (
        <div className="space-y-2">
            <span className="text-muted-foreground text-xs font-bold">
                Uprawnienia
            </span>

            <div className="flex flex-wrap gap-2">
                {visible.map((p) => (
                    <Badge
                        key={p}
                        variant="default"
                        showIcon={false}
                        className={cn(
                            'bg-card text-foreground border-border border',
                            'px-2 py-0.5 text-xs',
                        )}
                    >
                        {p}
                    </Badge>
                ))}

                {!expanded && hiddenCount > 0 ? (
                    <button
                        type="button"
                        onClick={() => setExpanded(true)}
                        className={cn(
                            'text-primary hover:text-primary/80',
                            'inline-flex items-center gap-0.5 text-xs font-bold transition-colors',
                        )}
                    >
                        +{hiddenCount} więcej
                        <ChevronDown className="size-3" aria-hidden="true" />
                    </button>
                ) : null}
            </div>
        </div>
    );
};
