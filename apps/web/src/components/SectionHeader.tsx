type HeadingTag = 'h1' | 'h2' | 'h3' | 'h4' | 'h5' | 'h6';

interface SectionHeaderProps {
    label: string;
    headingTag?: HeadingTag;
}

export const SectionHeader = ({
    label,
    headingTag: Heading = 'h2',
}: SectionHeaderProps) => (
    <Heading className="font-heading text-label text-muted-foreground uppercase">
        {label}
    </Heading>
);
