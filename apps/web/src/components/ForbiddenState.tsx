import type { ReactNode } from 'react';

import { cva, type VariantProps } from 'class-variance-authority';
import { Lock } from 'lucide-react';

import { cn } from '@/lib/cn';

// L26-DS-04: brak uprawnienia NIE jest pustym stanem (DESIGN.md §6) — to
// osobny wzorzec. Mówi wprost, że sekcja istnieje, ale rola użytkownika jej
// nie obejmuje, i wskazuje drogę (poproś o uprawnienia), zamiast udawać brak
// danych. Kafel w tonie warning odróżnia go od niebieskiego pustego stanu.
const forbiddenStateVariants = cva(
    'flex w-full flex-col items-center justify-center text-center',
    {
        variants: {
            variant: {
                default:
                    'bg-background gap-4 overflow-hidden rounded-sm border px-6 py-10',
                card: 'bg-card gap-4 overflow-hidden rounded-sm border p-6',
                inline: 'gap-3 px-2 py-4',
            },
        },
        defaultVariants: {
            variant: 'default',
        },
    },
);

type ForbiddenStateProps = {
    /** Nagłówek; domyślnie nazywa wprost brak dostępu. */
    title?: string;
    /** Wyjaśnienie i następny krok; domyślne prowadzi do właściciela szkoły. */
    description?: ReactNode;
    variant?: VariantProps<typeof forbiddenStateVariants>['variant'];
    /** Poziom nagłówka — jak w EmptyState, dla poprawnego konspektu strony. */
    titleAs?: 'h2' | 'h3' | 'h4' | 'p';
    /** Opcjonalna akcja, zwykle EmptyStateAction z linkiem powrotu. */
    action?: ReactNode;
    className?: string;
};

export const ForbiddenState = ({
    title = 'Brak dostępu do tej sekcji',
    description = 'Twoja rola w tej szkole nie obejmuje tego widoku. Jeśli go potrzebujesz, poproś właściciela lub biuro o nadanie uprawnień.',
    variant = 'default',
    titleAs: TitleTag = 'h2',
    action,
    className,
}: ForbiddenStateProps) => (
    <div
        data-slot="forbidden-state"
        className={cn(forbiddenStateVariants({ variant }), className)}
    >
        <div
            className={cn(
                'text-warning-text flex items-center justify-center bg-yellow-500/12',
                variant === 'inline'
                    ? 'size-10 rounded-lg'
                    : 'size-14 rounded-xl',
            )}
            aria-hidden="true"
        >
            <Lock className={variant === 'inline' ? 'size-5' : 'size-7'} />
        </div>

        <div className="space-y-2">
            <TitleTag
                className={cn(
                    'font-heading font-bold',
                    variant === 'inline' ? 'text-base' : 'text-xl',
                )}
            >
                {title}
            </TitleTag>

            {description && (
                <p className="text-muted-foreground max-w-prose text-sm text-balance">
                    {description}
                </p>
            )}
        </div>

        {action && <div>{action}</div>}
    </div>
);

export { forbiddenStateVariants };
