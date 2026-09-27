'use client';

import {
    useEffect,
    useMemo,
    useRef,
    useState,
    useTransition,
    type TransitionStartFunction,
} from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { ChevronLeft, ChevronRight, type LucideIcon } from 'lucide-react';
import { NavigationMenu as NavigationMenuPrimitive } from 'radix-ui';

import { Badge } from '@/components/ui/badge';

import { cn } from '@/lib/cn';

import type { TabOption } from './types';
import {
    getTabRailOverflow,
    getTabRailScrollDelta,
    isHrefActive,
    isHrefExactActive,
    joinHrefs,
} from './utils';

interface TabOptionMapped extends TabOption {
    href: string;
    active: boolean;
}

interface TabNavProps {
    baseHref: string;
    options: TabOption[];
    /** Polish accessible name for the tab list landmark: Radix falls back to
     *  its own English default ("Main") when this is left out. */
    ariaLabel: string;
    className?: string;
    contentClassName?: string;
    children: React.ReactNode;
}

export const TabNav = ({
    baseHref,
    options,
    ariaLabel,
    className,
    contentClassName,
    children,
}: TabNavProps) => {
    const [pending, startTransition] = useTransition();
    const pathname = usePathname();

    const optionsMapped: TabOptionMapped[] = useMemo(
        () =>
            options.map((option) => {
                const href = option.href ?? joinHrefs(baseHref, option.value);
                const active = option.exact
                    ? isHrefExactActive(pathname, href)
                    : isHrefActive(pathname, href);
                return { ...option, href, active };
            }),
        [baseHref, options, pathname],
    );

    const activeHref = optionsMapped.find((option) => option.active)?.href;

    if (!options.length) return null;

    return (
        <div className={cn('flex flex-col gap-6', className)}>
            <NavigationMenuPrimitive.Root aria-label={ariaLabel}>
                <TabNavList disabled={pending} activeHref={activeHref}>
                    {optionsMapped.map((option) => (
                        <TabNavLink
                            key={option.value}
                            href={option.href}
                            active={option.active}
                            icon={option.icon}
                            badge={option.badge}
                            startTransition={startTransition}
                        >
                            {option.label}
                        </TabNavLink>
                    ))}
                </TabNavList>
            </NavigationMenuPrimitive.Root>

            <TabNavContent pending={pending} className={contentClassName}>
                {children}
            </TabNavContent>
        </div>
    );
};

interface TabNavListProps {
    disabled: boolean;
    /** Changes with navigation, which is when the rail may need to move. */
    activeHref?: string;
    children: React.ReactNode;
}

// A line under the bar with the active item on a thicker segment, not the shadcn
// track-and-pill: it costs no fill and no shadow, and survives nine tabs by
// scrolling instead of shrinking the labels to icons.
const TabNavList = ({ disabled, activeHref, children }: TabNavListProps) => {
    const railRef = useRef<HTMLUListElement>(null);
    const [overflow, setOverflow] = useState({ start: false, end: false });

    // The rail only scrolls itself, never the page: `scrollIntoView` would also
    // move whatever the reader was looking at further down.
    useEffect(() => {
        const rail = railRef.current;
        const activeTab = rail?.querySelector('[aria-current="page"]');
        if (!rail || !activeTab) return;

        const railEdges = rail.getBoundingClientRect();
        const tabEdges = activeTab.getBoundingClientRect();

        rail.scrollLeft += getTabRailScrollDelta({
            railLeft: railEdges.left,
            railRight: railEdges.right,
            tabLeft: tabEdges.left,
            tabRight: tabEdges.right,
            // Clears the edge arrow (w-12), which would otherwise cover the tab.
            gutter: 48,
        });
    }, [activeHref]);

    // A tab cut at the edge read as an unlabelled icon; the arrow says the rail
    // goes on, and follows the rail as it scrolls or the window resizes.
    useEffect(() => {
        const rail = railRef.current;
        if (!rail) return;

        const update = () => setOverflow(getTabRailOverflow(rail));
        update();
        rail.addEventListener('scroll', update, { passive: true });
        const observer = new ResizeObserver(update);
        observer.observe(rail);
        return () => {
            rail.removeEventListener('scroll', update);
            observer.disconnect();
        };
    }, []);

    const scrollRail = (direction: 1 | -1) => {
        const rail = railRef.current;
        if (!rail) return;
        const reduceMotion = window.matchMedia(
            '(prefers-reduced-motion: reduce)',
        ).matches;
        rail.scrollBy({
            left: direction * rail.clientWidth * 0.8,
            behavior: reduceMotion ? 'auto' : 'smooth',
        });
    };

    return (
        // The rail is drawn by the wrapper, not the list: with the border on the
        // list the active tab hung a pixel below the scroll box, and `overflow-x:
        // auto` computes `overflow-y` to auto, so the browser offered a scrollbar.
        <div className="border-border relative border-b">
            <NavigationMenuPrimitive.List
                ref={railRef}
                className={cn(
                    'custom-scrollbar -mb-px flex w-full items-stretch gap-x-1 overflow-x-auto',
                    disabled && 'pointer-events-none opacity-70 select-none',
                )}
            >
                {children}
            </NavigationMenuPrimitive.List>
            {overflow.start && (
                <TabRailScrollButton
                    edge="start"
                    onClick={() => scrollRail(-1)}
                />
            )}
            {overflow.end && (
                <TabRailScrollButton edge="end" onClick={() => scrollRail(1)} />
            )}
        </div>
    );
};

// Pointer-only on purpose: a keyboard reader tabs onto the next link and the
// rail scrolls to it, so the arrow would be a stop that repeats the same move.
const TabRailScrollButton = ({
    edge,
    onClick,
}: {
    edge: 'start' | 'end';
    onClick: () => void;
}) => {
    const Icon = edge === 'start' ? ChevronLeft : ChevronRight;
    return (
        <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            data-tab-rail-scroll={edge}
            onClick={onClick}
            className={cn(
                'text-muted-foreground hover:text-foreground from-background via-background absolute inset-y-0 flex w-12 items-center to-transparent',
                edge === 'start'
                    ? 'left-0 justify-start bg-linear-to-r'
                    : 'right-0 justify-end bg-linear-to-l',
            )}
        >
            <Icon className="size-4" />
        </button>
    );
};

interface TabNavLinkProps {
    href: string;
    active: boolean;
    icon: LucideIcon;
    badge?: number;
    startTransition: TransitionStartFunction;
    children: React.ReactNode;
}

const TabNavLink = ({
    href,
    active,
    icon: Icon,
    badge,
    startTransition,
    children,
}: TabNavLinkProps) => (
    <NavigationMenuPrimitive.Item className="shrink-0">
        <NavigationMenuPrimitive.Link asChild>
            <Link
                href={href}
                replace
                onClick={() => startTransition(() => {})}
                aria-current={active ? 'page' : undefined}
                className={cn(
                    // 44 px below the `sm` breakpoint, the touch target
                    // `DESIGN.md` asks for. Padding alone gave 43, and a tab
                    // rail is the densest row of targets in the panel.
                    'group flex items-center gap-2 border-b-2 px-3 py-2.5 whitespace-nowrap max-sm:min-h-11',
                    'focus-visible:focus-ring rounded-t-md text-sm transition-colors',
                    active
                        ? 'border-primary-text text-foreground font-bold'
                        : 'hover:border-border text-muted-foreground hover:text-foreground border-transparent',
                )}
            >
                <Icon
                    className={cn(
                        'size-4 shrink-0 transition-colors',
                        active
                            ? 'text-primary-text'
                            : 'text-muted-foreground group-hover:text-foreground',
                    )}
                    aria-hidden="true"
                />
                {/* The label stays visible at every width. Hiding it left the
                    operations module as nine unlabelled glyphs, two pairs of
                    which were indistinguishable. */}
                <span>{children}</span>
                {badge != null && badge > 0 && (
                    <Badge variant="primary" className="tabular-nums">
                        {badge}
                    </Badge>
                )}
            </Link>
        </NavigationMenuPrimitive.Link>
    </NavigationMenuPrimitive.Item>
);

interface TabNavContentProps {
    pending: boolean;
    className?: string;
    children: React.ReactNode;
}

const TabNavContent = ({
    pending,
    className,
    children,
}: TabNavContentProps) => (
    // No box around the tab body: the rail above already separates it, and a
    // panel here produced three nested frames on one screen (panel, card,
    // hand-rolled row) on every module of the product.
    <div className={className} aria-busy={pending || undefined}>
        {/* A tab body is a page body: blocks placed one after another need air
            between them. Without it, a page that passes two siblings (summary
            tiles and a list) glued them together, and every such page had to
            remember its own wrapper. Pages that already pass a single wrapper
            with its own spacing are unaffected. */}
        <div
            className={cn(
                'space-y-6 transition-opacity',
                pending && 'pointer-events-none opacity-50 select-none',
            )}
        >
            {children}
        </div>
    </div>
);
