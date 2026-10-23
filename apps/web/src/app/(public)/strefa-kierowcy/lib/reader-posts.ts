import 'server-only';

import {
    getDriverZonePost,
    getDriverZonePosts,
} from '@/app/(dashboard)/strefa-kierowcy/lib/api';
import type { DriverZonePostsParams } from '@/app/(dashboard)/strefa-kierowcy/lib/api/params';
import { getCurrentUserOptional } from '@/server/auth/user';

import { getPublicDriverZonePost, getPublicDriverZonePosts } from './api';

// Posts carry personal save and complete buttons, so a signed-in reader needs the
// authenticated client; `publicQuery` sends no cookies, which keeps a guest's page ISR cacheable.
export const getDriverZonePostsForReader = async (
    params: DriverZonePostsParams,
) =>
    (await getCurrentUserOptional())
        ? getDriverZonePosts(params)
        : getPublicDriverZonePosts(params);

export const getDriverZonePostForReader = async (postUuid: string) =>
    (await getCurrentUserOptional())
        ? getDriverZonePost(postUuid)
        : getPublicDriverZonePost(postUuid);
