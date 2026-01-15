export const RoadIcon = () => {
    return (
        <>
            <path
                d="M50 350 Q100 250, 200 200 T350 50"
                stroke="hsl(var(--primary))"
                strokeWidth="40"
                strokeLinecap="round"
                className="opacity-20"
            />
            <path
                d="M50 350 Q100 250, 200 200 T350 50"
                stroke="hsl(var(--primary))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray="12 8"
                className="opacity-60"
            />
        </>
    );
};
