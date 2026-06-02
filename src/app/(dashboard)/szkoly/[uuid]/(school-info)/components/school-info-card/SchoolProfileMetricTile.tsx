import type { LucideIcon } from 'lucide-react';

interface SchoolProfileMetricTileProps {
    icon: LucideIcon;
    label: string;
    value: string;
}

export const SchoolProfileMetricTile = ({
    icon: Icon,
    label,
    value,
}: SchoolProfileMetricTileProps) => (
    <div className="rounded-xl border border-gray-100 bg-gray-50 p-3">
        <div className="flex items-center gap-2 text-gray-500">
            <Icon className="size-4 shrink-0" aria-hidden="true" />
            <span className="text-xs">{label}</span>
        </div>
        <p className="mt-1 text-lg font-bold text-gray-950">{value}</p>
    </div>
);
