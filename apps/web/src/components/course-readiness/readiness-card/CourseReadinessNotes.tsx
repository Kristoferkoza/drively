export const CourseReadinessNotes = ({ notes }: { notes: string }) => {
    if (!notes) return null;

    return (
        <div className="rounded-md border p-4">
            <h3 className="text-sm font-bold">Notatka wewnętrzna</h3>
            <p className="text-muted-foreground mt-2 text-sm">{notes}</p>
        </div>
    );
};
