import { Pressable, View, type TextStyle } from 'react-native';

import { Card, Heading, Label, Text } from '@/components/ui';
import { cn } from '@/lib/cn';

import type { DriverZonePost, DriverZonePostKind } from './api';
import {
    describePostMeta,
    isSavable,
    postColumnLabel,
    scanValue,
    spokenLabel,
    supportingLine,
} from './postMeta';

// The row, the lead card and the column header live in one file because they
// have to agree: a row shows a bare value under a header naming it, and the
// card shows the same fact as a sentence because it has no header over it. All
// read `postMeta`, so none decides on its own what an entry is worth saying.

// Dates and durations are scanned down a column rather than read (DESIGN.md
// section 5, point 4). fontVariant is a text style, so on the wrapping View it
// would reach nothing.
const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

// The newest entry is what somebody opened the screen for, so it is the one
// card and carries the one marker on the view. Its facts are a row's facts
// written as a sentence: there is no column header above a card.
export function PostLead({
    post,
    onPress,
}: {
    post: DriverZonePost;
    onPress: () => void;
}) {
    // The same mark the rows carry, computed the same way and fed to the same
    // announcement. The card lost it once while the screen reader kept reading
    // it, which is a state nothing on screen showed.
    const saved = isSavable(post) && post.isSaved;
    const meta = describePostMeta(post);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={spokenLabel(post, saved)}
            onPress={onPress}
            className="active:opacity-80"
        >
            <Card weight="hero" marker className="gap-2">
                <View className="flex-row items-center justify-between gap-3">
                    <Label>Najnowsze</Label>
                    {saved && <Label className="text-link">Zapisane</Label>}
                </View>

                <Heading className="text-section">{post.title}</Heading>

                {!!post.excerpt && (
                    <Text className="text-dense text-muted-foreground">
                        {post.excerpt}
                    </Text>
                )}

                {!!meta && (
                    <Text
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {meta}
                    </Text>
                )}
            </Card>
        </Pressable>
    );
}

// What turns the rows into a table: a bare date does not say which date it is.
// Callers render it beside the list rather than inside it, because a header
// that scrolls off with the first screenful leaves the rest of the rows bare.
// The negative margin gives back the `p-6` the screens put on `Screen`, so the
// hairline lines up with the row borders below.
export function PostColumnHeader({
    title,
    kind,
}: {
    title: string;
    kind: DriverZonePostKind;
}) {
    return (
        <View className="-mx-6 flex-row items-end justify-between border-b border-border px-6 pb-2">
            <Label>{title}</Label>
            <Label>{postColumnLabel(kind)}</Label>
        </View>
    );
}

// No chevron and no per-row chip: a trailing glyph on every line multiplies
// chrome by the number of entries, and a chip on every row marks the rule
// instead of the exception. The row pads to the screen gutter and leaves the
// bleed to the list around it, because a negative margin inside a scroll view
// is clipped by it.
export function PostRow({
    post,
    onPress,
    last = false,
    showSaved = true,
}: {
    post: DriverZonePost;
    onPress: () => void;
    /** No hairline under the last row, where it would hang under the list. */
    last?: boolean;
    /**
     * Off on the saved list, where every row is saved and the mark would repeat
     * the screen title once per line.
     */
    showSaved?: boolean;
}) {
    // One boolean for what is drawn and for what is announced. They were
    // allowed to disagree once and the screen reader named a state the screen
    // did not show.
    const saved = showSaved && isSavable(post) && post.isSaved;
    const supporting = supportingLine(post);
    const value = scanValue(post);

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={spokenLabel(post, saved)}
            onPress={onPress}
            className={cn(
                'flex-row items-start gap-3 px-6 py-3 active:bg-muted',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-1 gap-0.5">
                <Text weight="bold">{post.title}</Text>

                {!!supporting && (
                    <Text className="text-caption text-muted-foreground">
                        {supporting}
                    </Text>
                )}

                {saved && <Label className="text-link">Zapisane</Label>}
            </View>

            {!!value && (
                <Text
                    className="text-dense text-muted-foreground"
                    style={TABULAR}
                >
                    {value}
                </Text>
            )}
        </Pressable>
    );
}
