import { path } from '@/server/path';

export const driverZoneApiPaths = {
    posts: path('/api/v1/driver-zone/posts/'),
    postDetail: path('/api/v1/driver-zone/posts/{postUuid}/'),
    postKinds: path('/api/v1/driver-zone/post-kinds/'),
    postFilters: path('/api/v1/driver-zone/post-filters/'),
    educationalMaterialSubmissions: path(
        '/api/v1/driver-zone/educational-material-submissions/',
    ),
} as const;
