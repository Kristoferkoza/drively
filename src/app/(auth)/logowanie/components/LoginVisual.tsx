export const LoginVisual = () => (
    <div className="from-primary via-primary/80 to-secondary relative hidden flex-1 overflow-hidden bg-linear-to-br lg:flex">
        <div className="pointer-events-none absolute inset-0">
            <div
                className="absolute size-96 rounded-full bg-white/10 blur-3xl"
                style={{ top: '10%', left: '20%' }}
            />
            <div
                className="bg-secondary/30 absolute size-64 rounded-full blur-2xl"
                style={{ bottom: '20%', right: '10%' }}
            />
            <div
                className="absolute size-32 rounded-full bg-white/20 blur-xl"
                style={{ top: '40%', right: '30%' }}
            />
            <div
                className="bg-primary-foreground/10 absolute size-48 rounded-full blur-2xl"
                style={{ bottom: '40%', left: '10%' }}
            />
            <div
                className="absolute size-24 rotate-45 rounded-lg bg-white/10 blur-sm"
                style={{ top: '25%', right: '20%' }}
            />
            <div
                className="bg-secondary/20 absolute size-16 rotate-12 rounded-lg blur-sm"
                style={{ bottom: '30%', left: '25%' }}
            />
        </div>
    </div>
);
