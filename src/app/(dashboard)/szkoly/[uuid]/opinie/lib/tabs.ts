import { Percent, Star } from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

export const tabOptions: TabOption[] = [
    { value: 'lista', label: 'Opinie', icon: Star },
    { value: 'zdawalnosc', label: 'Zdawalność', icon: Percent },
];
