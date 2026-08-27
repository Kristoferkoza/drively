import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { authApiPaths } from '@/server/api-paths/auth';
import { dashboardApiPaths } from '@/server/api-paths/dashboard';
import { driverZoneApiPaths } from '@/server/api-paths/driver-zone';
import { licensingApiPaths } from '@/server/api-paths/licensing';
import { moderationApiPaths } from '@/server/api-paths/moderation';
import { myCoursesApiPaths } from '@/server/api-paths/my-courses';
import { paymentsApiPaths } from '@/server/api-paths/payments';
import { schoolsApiPaths } from '@/server/api-paths/schools';
import { theoryApiPaths } from '@/server/api-paths/theory';
import { userCalendarApiPaths } from '@/server/api-paths/user-calendar';

/**
 * `format()` returns the raw template when called without params. The type
 * forbids that for a templated path, so the test asks through a looser shape:
 * it wants the template with its placeholders, not a formatted address.
 */
type UnformattedPath = { format: (params?: Record<string, string>) => string };

const templates: [string, string][] = Object.entries({
    auth: authApiPaths,
    dashboard: dashboardApiPaths,
    driverZone: driverZoneApiPaths,
    licensing: licensingApiPaths,
    moderation: moderationApiPaths,
    myCourses: myCoursesApiPaths,
    payments: paymentsApiPaths,
    schools: schoolsApiPaths,
    theory: theoryApiPaths,
    userCalendar: userCalendarApiPaths,
}).flatMap(([group, paths]) =>
    Object.entries(paths).map(([name, path]): [string, string] => [
        `${group}.${name}`,
        (path as UnformattedPath).format(),
    ]),
);

// This file used to assert that thirty-one templates equal the string standing
// next to them in the source, which meant every address had to be edited twice
// and no test could ever disagree with the code (L26-HYG-34). What it asks now
// is what a wrong path actually does to the product, across all of them rather
// than the thirty-one someone remembered.
describe('api path templates', () => {
    it('covers every declared path', () => {
        assert.ok(
            templates.length > 200,
            `expected the whole catalogue, got ${templates.length}`,
        );
    });

    it('addresses the versioned API', () => {
        const strays = templates.filter(
            ([, template]) => !template.startsWith('/api/v1/'),
        );

        assert.deepEqual(strays, []);
    });

    it('ends every path with a slash', () => {
        // Django answers a slashless URL with a 301 to the slashed one, and a
        // redirected POST arrives without its body. A missing slash here is a
        // mutation that silently does nothing.
        const strays = templates.filter(
            ([, template]) => !template.endsWith('/'),
        );

        assert.deepEqual(strays, []);
    });

    it('names every parameter in a template it can fill', () => {
        const strays = templates.filter(([, template]) =>
            /\{\s*\}|\{[^}]*[^\w}][^}]*\}/.test(template),
        );

        assert.deepEqual(strays, []);
    });
});
