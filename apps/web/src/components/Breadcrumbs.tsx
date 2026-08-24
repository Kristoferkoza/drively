import Link from 'next/link';

import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
    name: string;
    path: string;
}

/**
 * QA-DESIGN-062: the public tree already computes this exact path for the
 * `BreadcrumbList` JSON-LD it hands search engines; nothing rendered it for
 * a reader. Pass the same items array to both.
 */
export const Breadcrumbs = ({ items }: { items: BreadcrumbItem[] }) => (
    <nav aria-label="Okruszki nawigacyjne" data-slot="breadcrumb">
        <ol className="text-muted-foreground flex flex-wrap items-center gap-1.5 text-sm">
            {items.map((item, index) => {
                const isLast = index === items.length - 1;

                return (
                    <li key={item.path} className="flex items-center gap-1.5">
                        {index > 0 && (
                            <ChevronRight
                                className="size-3.5 shrink-0"
                                aria-hidden="true"
                            />
                        )}
                        {isLast ? (
                            <span
                                className="text-foreground font-bold"
                                aria-current="page"
                            >
                                {item.name}
                            </span>
                        ) : (
                            <Link
                                href={item.path}
                                className="focus-visible:focus-ring hover:text-foreground rounded-md transition-colors"
                            >
                                {item.name}
                            </Link>
                        )}
                    </li>
                );
            })}
        </ol>
    </nav>
);
