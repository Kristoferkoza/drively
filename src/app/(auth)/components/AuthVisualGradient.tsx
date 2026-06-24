import { TraksaLogo } from '@/components/LogoLink';

export const AuthVisualGradient = () => (
    <div className="relative hidden overflow-hidden bg-gray-950 lg:flex">
        {/* Road at dusk — dark base with blue headlight glow */}
        <div className="pointer-events-none absolute inset-0">
            {/* Ambient background glow — headlights on wet asphalt */}
            <div
                className="absolute size-[500px] rounded-full bg-blue-600/20 blur-3xl"
                style={{
                    bottom: '-10%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                }}
            />
            {/* Upper atmosphere — subtle blue horizon */}
            <div className="absolute inset-x-0 top-0 h-1/2 bg-linear-to-b from-blue-600/8 to-transparent" />
            {/* Road perspective lines — dashed white centerline */}
            <svg
                className="absolute inset-0 h-full w-full opacity-20"
                viewBox="0 0 400 600"
                preserveAspectRatio="xMidYMid slice"
                aria-hidden="true"
            >
                {/* Left road edge */}
                <line
                    x1="80"
                    y1="600"
                    x2="180"
                    y2="200"
                    stroke="white"
                    strokeWidth="1.5"
                />
                {/* Right road edge */}
                <line
                    x1="320"
                    y1="600"
                    x2="220"
                    y2="200"
                    stroke="white"
                    strokeWidth="1.5"
                />
                {/* Center dashes — road marking */}
                <line
                    x1="200"
                    y1="600"
                    x2="200"
                    y2="200"
                    stroke="white"
                    strokeWidth="1.5"
                    strokeDasharray="24 16"
                />
            </svg>
            {/* Distant glow — vanishing point light */}
            <div
                className="absolute size-48 rounded-full bg-blue-400/15 blur-2xl"
                style={{
                    top: '28%',
                    left: '50%',
                    transform: 'translateX(-50%)',
                }}
            />
            {/* Small ambient particles */}
            <div
                className="absolute size-16 rounded-full bg-blue-300/10 blur-xl"
                style={{ top: '15%', right: '20%' }}
            />
            <div
                className="absolute size-12 rounded-full bg-blue-600/15 blur-lg"
                style={{ top: '60%', left: '15%' }}
            />
        </div>

        {/* Centered brand message */}
        <div className="relative z-10 flex w-full flex-col items-center justify-center gap-8 px-12 py-16 text-center">
            <TraksaLogo size={64} />

            <div className="space-y-3">
                <h2 className="text-3xl font-bold text-white">
                    Twoja droga do prawa jazdy
                </h2>
                <p className="text-base text-blue-100/70">
                    Teoria, kursy i postęp w jednym miejscu.
                    <br />
                    Zacznij dziś — egzamin będzie formalnością.
                </p>
            </div>

            <div className="flex flex-col gap-2 text-sm text-gray-400">
                <span className="flex items-center justify-center gap-2">
                    <span className="size-1.5 rounded-full bg-blue-400" />
                    Wszystkie pytania egzaminacyjne
                </span>
                <span className="flex items-center justify-center gap-2">
                    <span className="size-1.5 rounded-full bg-blue-400" />
                    Śledzenie postępu i statystyki
                </span>
                <span className="flex items-center justify-center gap-2">
                    <span className="size-1.5 rounded-full bg-blue-400" />
                    Powiadomienia o lekcjach
                </span>
            </div>
        </div>
    </div>
);
