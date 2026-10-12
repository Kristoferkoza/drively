// Beside a disabled button, in the open: a disabled button's tooltip opens
// neither from the keyboard nor by touch.
export const UnmetRequirementsNote = ({
    id,
    title,
    labels,
}: {
    id: string;
    title: string;
    labels: string[];
}) => (
    <div id={id} className="space-y-1 text-xs">
        <p className="font-bold">{title}</p>
        <ul className="text-muted-foreground list-disc space-y-1 pl-4">
            {labels.map((label) => (
                <li key={label}>{label}</li>
            ))}
        </ul>
    </div>
);
