type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

interface SectionHeaderProps {
    label: string;
    headingTag?: HeadingTag;
}

export const SectionHeader = ({
    label,
    headingTag: Heading = 'h2',
}: SectionHeaderProps) => (
    <Heading className="text-muted-foreground font-bold tracking-wide uppercase">
        {label}
    </Heading>
);
