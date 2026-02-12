'use client';

interface SectionHeaderProps {
    title: string;
    description: string;
    titleId?: string;
}

export const SectionHeader = ({
    title,
    description,
    titleId,
}: SectionHeaderProps) => (
    <header className="space-y-1">
        <h3 id={titleId} className="font-bold">
            {title}
        </h3>
        <p className="text-muted-foreground text-sm">{description}</p>
    </header>
);
