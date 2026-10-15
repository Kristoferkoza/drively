interface ReadOnlyNoticeProps {
    notice: string | null;
}

// The panel's one "view only" bar: a reader without the editing right keeps the
// disabled fields and gets this sentence above them.
export const ReadOnlyNotice = ({ notice }: ReadOnlyNoticeProps) => {
    if (!notice) return null;

    return (
        <div className="text-warning-text rounded-md border border-yellow-500/30 bg-yellow-500/12 px-4 py-3 text-sm">
            {notice}
        </div>
    );
};
