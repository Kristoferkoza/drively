import { Separator } from './ui/separator';

export const SeparatorWithText = ({ text }: { text: string }) => (
    <div className="relative">
        <Separator />
        <span className="bg-background text-muted-foreground absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 px-3 text-xs">
            {text}
        </span>
    </div>
);
