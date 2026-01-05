interface SectionHeaderProps {
    title: string;
    description: string;
}

export const SectionHeader = ({ title, description }: SectionHeaderProps) => (
    <div className="text-center">
        <h2 className="text-foreground mb-4 text-2xl font-bold md:text-3xl">
            {title}
        </h2>
        <p className="text-muted-foreground mx-auto max-w-2xl text-lg">
            {description}
        </p>
    </div>
);
