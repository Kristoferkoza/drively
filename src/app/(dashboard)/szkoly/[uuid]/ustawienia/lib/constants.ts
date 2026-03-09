import { Building2, Calendar, FileText, Settings, Wallet } from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

export const tabOptions: TabOption[] = [
    { value: 'dane', label: 'Dane', icon: FileText },
    { value: 'dostepnosc', label: 'Godziny pracy', icon: Calendar },
    { value: 'organizacja', label: 'Organizacja', icon: Building2 },
    { value: 'cennik', label: 'Cennik', icon: Wallet },
    { value: 'preferencje', label: 'Preferencje', icon: Settings },
];
