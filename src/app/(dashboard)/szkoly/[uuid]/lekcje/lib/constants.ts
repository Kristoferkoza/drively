import { CalendarClock, History } from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

export const tabOptions: TabOption[] = [
    { value: 'nadchodzace', label: 'Nadchodzące', icon: CalendarClock },
    { value: 'przeszle', label: 'Przeszłe', icon: History },
];
