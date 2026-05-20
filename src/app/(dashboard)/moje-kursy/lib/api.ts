import 'server-only';

import { api } from '@/server';
import { rawUserConnectionsSchema } from '@/app/(dashboard)/profil/powiazania/lib/schemas';

export const getMyCourses = async () => {
    const response = await api.get('/api/v1/schools/connections/');
    if (!response.ok) return [];

    const raw = await response.json();
    return rawUserConnectionsSchema.parse(raw).studentCourses;
};
