'use client';

interface CourseProgressPanelProps {
    theoryDoneTotal: number;
    theoryMinTotal: number;
    practiceDone: number;
    practiceMin: number;
}

export const CourseProgressPanel = ({
    theoryDoneTotal,
    theoryMinTotal,
    practiceDone,
    practiceMin,
}: CourseProgressPanelProps) => (
    <div className="bg-muted/50 rounded-lg p-3">
        <p className="text-muted-foreground text-xs">
            Postęp (minima wg kategorii)
        </p>

        <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <p className="text-sm">
                <span className="text-muted-foreground">
                    Teoria + pierwsza pomoc:{' '}
                </span>
                <span className="font-bold">
                    {theoryDoneTotal}/{theoryMinTotal}h
                </span>
            </p>
            <p className="text-sm">
                <span className="text-muted-foreground">Praktyka: </span>
                <span className="font-bold">
                    {practiceDone}/{practiceMin}h
                </span>
            </p>
        </div>
    </div>
);
