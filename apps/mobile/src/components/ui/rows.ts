import { type ReactNode } from 'react';

type RowPosition = { index: number; first: boolean; last: boolean };

// Where a row sits in its list, for the hairline contract of `Row` and `NavRow`;
// a `FlatList` renders its own rows, so its `renderItem` asks this directly.
export function rowPosition(
    index: number,
    items: { length: number },
): RowPosition {
    return { index, first: index === 0, last: index === items.length - 1 };
}

// `items.map` that also tells each row where it sits, so no call site counts
// `length - 1`. Each row keeps the key its caller gives it.
export function mapRows<T>(
    items: readonly T[],
    render: (item: T, position: RowPosition) => ReactNode,
): ReactNode[] {
    return items.map((item, index) => render(item, rowPosition(index, items)));
}
