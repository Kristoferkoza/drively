export const CarIcon = () => (
    <g transform="translate(160, 160) rotate(-35)">
        {/* Car shadow */}
        <ellipse
            cx="35"
            cy="55"
            rx="40"
            ry="8"
            fill="hsl(var(--primary))"
            className="opacity-10"
        />

        {/* Car body */}
        <rect
            x="5"
            y="20"
            width="60"
            height="25"
            rx="5"
            fill="hsl(var(--primary))"
            className="opacity-80"
        />
        <path
            d="M15 20 L20 5 L50 5 L55 20"
            fill="hsl(var(--primary))"
            className="opacity-70"
        />

        {/* Windows */}
        <path
            d="M18 18 L22 7 L48 7 L52 18"
            fill="hsl(var(--background))"
            className="opacity-90"
        />

        {/* Wheels */}
        <circle
            cx="18"
            cy="45"
            r="10"
            fill="hsl(var(--foreground))"
            className="opacity-80"
        />
        <circle
            cx="18"
            cy="45"
            r="5"
            fill="hsl(var(--muted))"
            className="opacity-60"
        />
        <circle
            cx="52"
            cy="45"
            r="10"
            fill="hsl(var(--foreground))"
            className="opacity-80"
        />
        <circle
            cx="52"
            cy="45"
            r="5"
            fill="hsl(var(--muted))"
            className="opacity-60"
        />

        {/* Headlights */}
        <rect
            x="55"
            y="28"
            width="8"
            height="5"
            rx="2"
            fill="hsl(var(--secondary))"
            className="opacity-60"
        />
        <rect
            x="55"
            y="36"
            width="8"
            height="5"
            rx="2"
            fill="hsl(var(--destructive))"
            className="opacity-40"
        />
    </g>
);
