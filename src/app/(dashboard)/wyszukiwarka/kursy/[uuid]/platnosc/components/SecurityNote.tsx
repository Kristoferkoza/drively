import { Lock } from 'lucide-react';

export const SecurityNote = () => (
    <div className="text-muted-foreground flex items-center justify-center gap-2 text-sm">
        <Lock className="size-4 shrink-0" aria-hidden="true" />
        <span>Płatność zabezpieczona szyfrowaniem SSL</span>
    </div>
);
