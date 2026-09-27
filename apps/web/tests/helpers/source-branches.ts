import assert from 'node:assert/strict';

// Slices the text between one guard (`if (isForbidden(...`) and the next sibling
// statement, so an assertion is bound to that branch rather than the whole file.
export const guardBranch = (
    source: string,
    startPattern: RegExp,
    endPattern: RegExp,
): string => {
    const start = source.search(startPattern);
    assert.notEqual(start, -1, `${startPattern} not found in source`);
    const afterStart = start + 1;
    const endMatch = endPattern.exec(source.slice(afterStart));
    const end = endMatch ? afterStart + endMatch.index : source.length;
    return source.slice(start, end);
};

// The next statement at the 4-space function-body indent (a sibling `if`, a `const`
// after the guards, or the final `return`), so a slice stops at its own branch.
export const NEXT_TOP_LEVEL_STATEMENT = /\n {4}(?:if|const|return)\b/;
