// Every React Query key the app uses, built here and nowhere else, so an
// invalidation after a mutation matches the read by construction rather than
// by two files spelling the same string. Each domain starts with `all`, and
// every other key of the domain begins with it, which `keys.test.ts` pins.

// A key part may be `undefined` while a screen waits for its route param;
// React Query serialises it and `enabled` keeps the fetch from running.
type Part = string | number | boolean | null | undefined;

const domain = <const Root extends string>(root: Root) => [root] as const;

export const keys = {
    me: {
        all: domain('me'),
    },
    memberships: {
        all: domain('memberships'),
        school: (schoolUuid: Part) => ['memberships', schoolUuid] as const,
        detail: (schoolUuid: Part) =>
            ['memberships', schoolUuid, 'detail'] as const,
    },
    courses: {
        all: domain('courses'),
        list: ['courses', 'list'] as const,
        detail: (uuid: Part) => ['courses', uuid] as const,
        exams: (uuid: Part) => ['courses', uuid, 'exams'] as const,
        lessons: (uuid: Part, dateFrom: Part) =>
            ['courses', uuid, 'lessons', dateFrom] as const,
        chat: (uuid: Part) => ['courses', uuid, 'chat'] as const,
        readiness: (uuid: Part) => ['courses', uuid, 'readiness'] as const,
        slots: (uuid: Part, dateFrom: Part) =>
            ['courses', uuid, 'slots', dateFrom] as const,
    },
    userCalendar: {
        all: domain('user-calendar'),
        range: (dateFrom: Part, dateTo: Part) =>
            ['user-calendar', dateFrom, dateTo] as const,
    },
    notifications: {
        all: domain('notifications'),
        list: (status: Part) => ['notifications', status] as const,
        preferences: ['notifications', 'preferences'] as const,
    },
    driverZone: {
        all: domain('driver-zone'),
        postsAll: ['driver-zone', 'posts'] as const,
        posts: (kind: Part, search: Part) =>
            ['driver-zone', 'posts', kind, search] as const,
        post: (uuid: Part) => ['driver-zone', 'post', uuid] as const,
        savedMaterials: ['driver-zone', 'saved-materials'] as const,
    },
    theory: {
        all: domain('theory'),
        access: ['theory', 'access'] as const,
        categories: ['theory', 'categories'] as const,
        summaries: ['theory', 'summary'] as const,
        summary: (code: Part) => ['theory', 'summary', code] as const,
        attemptsAll: ['theory', 'attempts'] as const,
        attempts: (code: Part) => ['theory', 'attempts', code] as const,
        categoryList: (code: Part) =>
            ['theory', 'category-list', code] as const,
        catalogManifest: (code: Part) =>
            ['theory', 'catalog', 'manifest', code] as const,
        catalogAttribution: ['theory', 'catalog-attribution'] as const,
        practice: (part: Part, code: Part, attempt: number, offline: boolean) =>
            ['theory', 'practice', part, code, attempt, offline] as const,
    },
    schoolSearch: {
        all: domain('school-search'),
        results: (category: Part, city: Part) =>
            ['school-search', category, city] as const,
    },
    publicSchool: {
        all: domain('public-school'),
        detail: (uuid: Part) => ['public-school', uuid] as const,
    },
    payments: {
        all: domain('payments'),
        detail: (uuid: Part) => ['payments', uuid] as const,
        subscriptions: ['payments', 'subscriptions'] as const,
    },
    profile: {
        all: domain('profile'),
        loginHistory: ['profile', 'login-history'] as const,
        hourBalances: ['profile', 'hour-balances'] as const,
        serviceOrders: ['profile', 'service-orders'] as const,
    },
    school: {
        all: domain('school'),
        detail: ['school', 'detail'] as const,
        settings: (schoolUuid: Part) =>
            ['school', 'settings', schoolUuid] as const,
        dashboardAll: ['school', 'dashboard'] as const,
        dashboard: (schoolUuid: Part) =>
            ['school', 'dashboard', schoolUuid] as const,
        finances: (schoolUuid: Part) =>
            ['school', 'finances', schoolUuid] as const,
        offers: (schoolUuid: Part) => ['school', 'offers', schoolUuid] as const,
        reviews: (schoolUuid: Part) =>
            ['school', 'reviews', schoolUuid] as const,
    },
    schoolCalendar: {
        all: domain('school-calendar'),
        school: (schoolUuid: Part) => ['school-calendar', schoolUuid] as const,
        range: (schoolUuid: Part, dateFrom: Part) =>
            ['school-calendar', schoolUuid, dateFrom] as const,
    },
    slots: {
        all: domain('slot-preview'),
        preview: (
            schoolUuid: Part,
            dateFrom: Part,
            dateTo: Part,
            durationMinutes: number,
        ) =>
            [
                'slot-preview',
                schoolUuid,
                dateFrom,
                dateTo,
                durationMinutes,
            ] as const,
    },
    availability: {
        all: domain('my-availability'),
        mine: (schoolUuid: Part) => ['my-availability', schoolUuid] as const,
    },
    lessons: {
        all: domain('school-lessons'),
        school: (schoolUuid: Part) => ['school-lessons', schoolUuid] as const,
        list: (schoolUuid: Part, filterKey: Part) =>
            ['school-lessons', schoolUuid, 'list', filterKey] as const,
        detail: (schoolUuid: Part, uuid: Part) =>
            ['school-lessons', schoolUuid, uuid] as const,
    },
    documentation: {
        all: domain('school-documentation'),
        lesson: (schoolUuid: Part, uuid: Part) =>
            ['school-documentation', schoolUuid, uuid] as const,
        amendments: (schoolUuid: Part, uuid: Part) =>
            ['school-documentation', schoolUuid, uuid, 'amendments'] as const,
        audit: (schoolUuid: Part, uuid: Part) =>
            ['school-documentation', schoolUuid, uuid, 'audit'] as const,
        outstandingAll: ['school-documentation', 'outstanding'] as const,
        // Under `outstandingAll`, so signing an entry refreshes the counts too.
        backlog: ['school-documentation', 'outstanding', 'backlog'] as const,
        outstanding: (schoolUuid: Part, dueLevel: Part) =>
            [
                'school-documentation',
                'outstanding',
                schoolUuid,
                dueLevel,
            ] as const,
    },
    staff: {
        all: domain('school-staff'),
        list: (schoolUuid: Part) => ['school-staff', schoolUuid] as const,
        member: (schoolUuid: Part, uuid: Part) =>
            ['school-staff', schoolUuid, 'member', uuid] as const,
        permissionCatalog: (schoolUuid: Part) =>
            ['school-staff', schoolUuid, 'permission-catalog'] as const,
    },
    students: {
        all: domain('school-students'),
        list: (schoolUuid: Part, search: Part, status: Part) =>
            ['school-students', schoolUuid, 'list', search, status] as const,
        waiting: (schoolUuid: Part) =>
            ['school-students', schoolUuid, 'waiting'] as const,
        detail: (schoolUuid: Part, uuid: Part) =>
            ['school-students', schoolUuid, uuid] as const,
    },
    vehicles: {
        all: domain('school-vehicles'),
        list: (schoolUuid: Part) => ['school-vehicles', schoolUuid] as const,
        detail: (schoolUuid: Part, uuid: Part) =>
            ['school-vehicles', schoolUuid, uuid] as const,
    },
    inbox: {
        all: domain('operations-inbox'),
        list: (schoolUuid: Part, bucket: Part) =>
            ['operations-inbox', schoolUuid, bucket] as const,
    },
    officeTasks: {
        all: domain('office-tasks'),
        school: (schoolUuid: Part) => ['office-tasks', schoolUuid] as const,
        list: (schoolUuid: Part, includeDone: boolean) =>
            ['office-tasks', schoolUuid, includeDone] as const,
    },
    leads: {
        all: domain('student-leads'),
        list: (schoolUuid: Part, includeClosed: boolean) =>
            ['student-leads', schoolUuid, includeClosed] as const,
    },
    chat: {
        all: domain('school-chat'),
        threads: (schoolUuid: Part) =>
            ['school-chat', schoolUuid, 'threads'] as const,
        conversation: (schoolUuid: Part, uuid: Part) =>
            ['school-chat', schoolUuid, 'conversation', uuid] as const,
    },
} as const;
