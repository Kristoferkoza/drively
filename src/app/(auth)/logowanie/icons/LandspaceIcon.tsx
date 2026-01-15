export const LandscapeIcon = () => (
    <>
        <g className="opacity-30">
            <circle cx="80" cy="120" r="25" fill="hsl(var(--primary))" />
            <circle cx="95" cy="110" r="20" fill="hsl(var(--primary))" />
            <circle cx="70" cy="130" r="18" fill="hsl(var(--primary))" />
            <rect
                x="78"
                y="140"
                width="6"
                height="20"
                fill="hsl(var(--muted-foreground))"
            />
        </g>
        <g className="opacity-25">
            <circle cx="320" cy="150" r="20" fill="hsl(var(--secondary))" />
            <circle cx="332" cy="142" r="15" fill="hsl(var(--secondary))" />
            <rect
                x="318"
                y="165"
                width="5"
                height="15"
                fill="hsl(var(--muted-foreground))"
            />
        </g>
    </>
);
