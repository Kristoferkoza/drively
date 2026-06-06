import { path } from '@/server/path';

export const driverZoneApiPaths = {
    posts: path('/api/v1/driver-zone/posts/'),
    postKinds: path('/api/v1/driver-zone/post-kinds/'),
} as const;
