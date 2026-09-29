import {
    Camera,
    CreditCard,
    Link2,
    LogOut,
    Settings,
    Shield,
    User,
    UserCircle,
} from 'lucide-react';

import type { TabOption } from '@/components/tab-nav';

export const tabOptions: [TabOption, ...TabOption[]] = [
    { value: 'dane', label: 'Dane osobowe', icon: User },
    { value: 'zdjecie', label: 'Zdjęcie profilowe', icon: Camera },
    { value: 'konto', label: 'Konto', icon: UserCircle },
    { value: 'powiazania', label: 'Powiązania', icon: Link2 },
    { value: 'platnosci', label: 'Płatności', icon: CreditCard },
    { value: 'bezpieczenstwo', label: 'Bezpieczeństwo', icon: Shield },
    { value: 'preferencje', label: 'Preferencje', icon: Settings },
    { value: 'akcje', label: 'Akcje', icon: LogOut },
];
