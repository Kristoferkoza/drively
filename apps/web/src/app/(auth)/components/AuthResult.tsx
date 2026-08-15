import type { ReactNode } from 'react';

import type { LucideIcon } from 'lucide-react';

import { signTileVariants } from '@/components/brand/SignTile';
import { Spinner } from '@/components/ui/spinner';

import { cn } from '@/lib/cn';

interface AuthResultProps {
    icon: LucideIcon;
    // ReactNode, not string: a title may need to keep a hyphenated word such as
    // "e-mail" on one line, which takes an element.
    title: ReactNode;
    description?: ReactNode;
    // Danger tone for failure screens; brand blue otherwise.
    tone?: 'brand' | 'danger';
    // Show a spinner in the tile instead of the icon while an async check runs.
    loading?: boolean;
    // Action button, form or callouts rendered under the copy.
    children?: ReactNode;
}

// Shared hero for the auth result screens (password reset done, verification
// e-mail sent, confirmation): a square L-plate tile (Tablica grammar, not a
// round tinted disc), the heading and the supporting line. What follows the
// copy differs per screen, so it comes in as children.
export const AuthResult = ({
    icon: Icon,
    title,
    description,
    tone = 'brand',
    loading = false,
    children,
}: AuthResultProps) => (
    <div className="text-center">
        <div
            className={cn(
                signTileVariants({ variant: 'soft', size: 'lg' }),
                'mx-auto mb-6',
                tone === 'danger' && 'bg-destructive/10 text-danger-text',
            )}
            aria-hidden="true"
        >
            {loading ? <Spinner /> : <Icon className="size-7 shrink-0" />}
        </div>

        <h1 className="text-foreground mb-3 text-3xl font-bold text-balance">
            {title}
        </h1>

        {description && (
            <p className="text-muted-foreground mb-6">{description}</p>
        )}

        {children}
    </div>
);
