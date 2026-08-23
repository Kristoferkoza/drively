import assert from 'node:assert/strict';

// QA-TESTS-004: a guard test that checks two identifiers are each present
// somewhere in a file proves nothing about which branch either one is in,
// so swapping two early-return bodies leaves it green. This slices the text
// between one guard (`if (isForbidden(...`) and the next sibling statement,
// so an assertion made against the slice is bound to that branch, not the
// whole file.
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

// The next statement at this codebase's function-body indent (4 spaces):
// the next sibling `if`, the first `const` after the guards, or the final
// unconditional `return`. Ends a guard slice there instead of swallowing
// whatever branch comes after it.
export const NEXT_TOP_LEVEL_STATEMENT = /\n {4}(?:if|const|return)\b/;
