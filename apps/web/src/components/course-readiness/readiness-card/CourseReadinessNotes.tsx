import { Heading } from '@/components/Heading';

export const CourseReadinessNotes = ({ notes }: { notes: string }) => {
    if (!notes) return null;

    return (
        <div className="rounded-md border p-4">
            <Heading level={3}>Notatka wewnętrzna</Heading>
            <p className="text-muted-foreground mt-2 text-sm">{notes}</p>
        </div>
    );
};
