import { cn } from '@/lib/cn';

import { segmentFocusClassName } from './segment-focus';

// One typed part of a date (dd, mm, rrrr) and the dots between them, shared by
// every field that takes a date from the keyboard.
export const dateSegmentClassName = cn(
    '-mx-0.5 rounded-md px-1 py-0.5 tabular-nums transition-colors outline-none',
    segmentFocusClassName,
    'data-[placeholder=true]:text-muted-foreground',
    'data-[type=literal]:text-muted-foreground data-[type=literal]:mx-0 data-[type=literal]:px-0 data-[type=literal]:py-0',
    'data-[type=literal]:focus:text-muted-foreground data-[type=literal]:focus:bg-transparent',
);
