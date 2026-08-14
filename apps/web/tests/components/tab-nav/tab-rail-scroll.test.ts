import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getTabRailScrollDelta } from '@/components/tab-nav/utils';

// A rail 300 wide starting at 0, the way a phone sees it.
const rail = { railLeft: 0, railRight: 300 };

describe('tab rail scrolling', () => {
    it('leaves a tab that is already readable alone', () => {
        assert.equal(
            getTabRailScrollDelta({ ...rail, tabLeft: 40, tabRight: 140 }),
            0,
        );
    });

    it('scrolls right to reach a tab past the end of the rail', () => {
        // Tab ends 60 past the rail, plus the 16 gutter.
        assert.equal(
            getTabRailScrollDelta({ ...rail, tabLeft: 280, tabRight: 360 }),
            76,
        );
    });

    it('scrolls left to reach a tab before the start of the rail', () => {
        assert.equal(
            getTabRailScrollDelta({ ...rail, tabLeft: -50, tabRight: 30 }),
            -66,
        );
    });

    it('keeps a gutter, so the tab does not sit flush against the edge', () => {
        // Fits by a hair on the right: still nudged by the missing gutter.
        assert.equal(
            getTabRailScrollDelta({ ...rail, tabLeft: 200, tabRight: 295 }),
            11,
        );
        assert.equal(
            getTabRailScrollDelta({
                ...rail,
                tabLeft: 200,
                tabRight: 295,
                gutter: 0,
            }),
            0,
        );
    });
});
