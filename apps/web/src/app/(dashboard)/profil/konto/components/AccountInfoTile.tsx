import type { LucideIcon } from 'lucide-react';

interface AccountInfoTileProps {
    icon: LucideIcon;
    label: string;
    children: React.ReactNode;
}

export const AccountInfoTile = ({
    icon: Icon,
    label,
    children,
}: AccountInfoTileProps) => (
    <div className="bg-muted/50 flex items-start gap-3 rounded-lg p-4">
        <Icon
            className="text-muted-foreground mt-0.5 size-5 shrink-0"
            aria-hidden="true"
        />
        <div className="min-w-0 flex-1">
            <p className="text-muted-foreground text-sm">{label}</p>
            <div className="mt-1">{children}</div>
        </div>
    </div>
);
