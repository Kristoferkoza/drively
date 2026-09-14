import { Heading } from '@/components/Heading';

type HeadingLevel = 1 | 2 | 3 | 4 | 5 | 6;

interface SectionHeaderProps {
    label: string;
    level?: HeadingLevel;
}

export const SectionHeader = ({ label, level = 2 }: SectionHeaderProps) => (
    <Heading level={level} size="label">
        {label}
    </Heading>
);
