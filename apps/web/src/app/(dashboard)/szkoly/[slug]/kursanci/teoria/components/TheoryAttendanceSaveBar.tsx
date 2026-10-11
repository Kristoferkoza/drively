import { StickyCTAWrapper } from '@/components/StickyCTAWrapper';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

/** In reach on a list of ninety, with how much is done. */
export const TheoryAttendanceSaveBar = ({
    markedCount,
    total,
    savedNothing,
    pending,
}: {
    markedCount: number;
    total: number;
    savedNothing: boolean;
    pending: boolean;
}) => (
    <StickyCTAWrapper className="flex flex-wrap items-center justify-between gap-3">
        <div className="space-y-1">
            <p className="text-sm font-bold tabular-nums">
                Zaznaczono {markedCount} z {total}
            </p>
            {savedNothing && markedCount === 0 && (
                <p role="status" className="text-muted-foreground text-xs">
                    Nic nie zapisano: nikt na liście nie ma jeszcze wpisu.
                </p>
            )}
        </div>
        <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Zapisz obecność
        </Button>
    </StickyCTAWrapper>
);
