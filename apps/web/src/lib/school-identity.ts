// A school with no cover still gets to look like itself: every one of them used
// to render the same sky panel, so a page of them was a column of identical
// tiles. What varies is the geometry of a hairline pattern, never the hue,
// because the brand is one blue and colour is reserved for signalling state.
// Nothing is stored: the variant is a function of the name.

const LINE = 'currentColor';

/**
 * Four motifs, far enough apart to read as different at a glance and quiet
 * enough that none of them competes with the sign standing on top.
 */
const COVER_PATTERNS = [
    // Diagonal rise.
    `repeating-linear-gradient(45deg, transparent 0 13px, ${LINE} 13px 14px)`,
    // Diagonal fall, wider, so it does not read as the mirror of the first.
    `repeating-linear-gradient(-45deg, transparent 0 19px, ${LINE} 19px 20px)`,
    // Horizontal rule, like a ruled page.
    `repeating-linear-gradient(0deg, transparent 0 15px, ${LINE} 15px 16px)`,
    // Grid, both axes at once.
    `repeating-linear-gradient(0deg, transparent 0 21px, ${LINE} 21px 22px),
     repeating-linear-gradient(90deg, transparent 0 21px, ${LINE} 21px 22px)`,
] as const;

/**
 * Small, stable and only ever used to pick an index, so a cheap string hash is
 * the whole requirement. It must not change between renders or between the
 * server and the client, which rules out anything random.
 */
const hashString = (value: string) => {
    let hash = 0;

    for (let index = 0; index < value.length; index += 1) {
        hash = (hash * 31 + value.charCodeAt(index)) | 0;
    }

    return Math.abs(hash);
};

export const getSchoolCoverPattern = (schoolName: string) =>
    COVER_PATTERNS[hashString(schoolName) % COVER_PATTERNS.length];

export const SCHOOL_COVER_PATTERN_COUNT = COVER_PATTERNS.length;
