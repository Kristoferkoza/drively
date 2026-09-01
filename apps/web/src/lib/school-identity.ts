/**
 * A school that has not uploaded a cover still gets to look like itself.
 *
 * Every school without a photo used to render the same sky panel with the same
 * building sign, so a page of them was a column of identical tiles. What varies
 * here is the geometry of a hairline pattern, never the hue: the brand is
 * deliberately one blue, and `DESIGN.md` reserves colour for signalling a state
 * rather than for telling two rows apart. The pattern draws in `currentColor`,
 * so the tint keeps coming from a token class at the call site.
 *
 * Nothing is stored. The variant is a function of the name, so it survives a
 * rebuild, a reseed and a new environment, and it disappears by itself the
 * moment the school uploads a real photo.
 */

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
