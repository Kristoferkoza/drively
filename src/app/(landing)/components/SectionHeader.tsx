interface SectionHeaderProps {
    title: string;
    description: string;
    eyebrow?: string;
}

export const SectionHeader = ({
    title,
    description,
    eyebrow,
}: SectionHeaderProps) => (
    <div className="text-center">
        {eyebrow && (
            <p className="mb-3 text-sm font-bold tracking-widest text-blue-600 uppercase">
                {eyebrow}
            </p>
        )}
        <h2 className="text-foreground mb-4 text-2xl font-bold md:text-3xl">
            {title}
        </h2>
        <p className="text-muted-foreground mx-auto max-w-2xl text-lg">
            {description}
        </p>
    </div>
);
