interface ClusterIconProps {
    markerCount: number;
}

export const ClusterIcon = ({ markerCount }: ClusterIconProps) => (
    <div className="bg-background text-foreground border-primary/30 flex size-10 items-center justify-center rounded-full border-2 text-sm font-bold shadow-lg">
        {markerCount}
    </div>
);
