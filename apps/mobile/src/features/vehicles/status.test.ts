import { type Vehicle } from './api';
import { getVehicleNotice } from './status';

/**
 * The vehicle detail screen answers one question first: can this car be driven
 * today. `getVehicleNotice` is that answer, and it has four outcomes, so it is
 * tested here rather than through the screen.
 *
 * The fixture states `licenseCategoryName` as the code itself, because that is
 * what the backend sends: the serializer maps the field to
 * `license_category.name`, and the licensing seed sets `name` equal to `code`
 * for every driving category. The older fixtures in this folder say "Prawo
 * jazdy kat. B", a string no deployment has ever produced.
 */
const TODAY = new Date(2026, 0, 10); // 2026-01-10

const vehicle = (overrides: Partial<Vehicle> = {}): Vehicle => ({
    uuid: 'v-1',
    brand: 'Toyota',
    model: 'Yaris',
    year: 2022,
    registrationNumber: 'WA 12345',
    licenseCategory: 'B',
    licenseCategoryName: 'B',
    transmission: 'MANUAL',
    status: 'ACTIVE',
    inspectionValidUntil: '2026-06-30',
    insuranceValidUntil: '2026-06-30',
    autocascoValidUntil: null,
    serviceNotes: '',
    isActive: true,
    scheduledLessonsCount: 0,
    completedLessonsCount: 0,
    ...overrides,
});

const NO_BLOCK =
    'Aplikacja nie blokuje przez to planowania jazd, o dopuszczeniu pojazdu do ruchu decyduje szkoła.';

describe('getVehicleNotice', () => {
    it('says nothing about a car whose mandatory papers are valid', () => {
        expect(getVehicleNotice(vehicle(), TODAY)).toBeNull();
    });

    // The regression this function exists to prevent. Autocasco is optional
    // cover, so a single AC date must never stand in for the two papers that
    // decide whether the car may be driven. Asking `nearestValidity` here
    // answered "AC, valid until 2030" and the screen showed no card at all.
    it('warns about the missing papers even when autocasco has a date', () => {
        const notice = getVehicleNotice(
            vehicle({
                inspectionValidUntil: null,
                insuranceValidUntil: null,
                autocascoValidUntil: '2030-01-01',
            }),
            TODAY,
        );

        expect(notice).toEqual({
            variant: 'warning',
            label: 'Brak terminów',
            description: `Nikt nie wpisał daty przeglądu ani ubezpieczenia OC. ${NO_BLOCK}`,
        });
    });

    it('names the single paper that is missing', () => {
        expect(
            getVehicleNotice(vehicle({ insuranceValidUntil: null }), TODAY),
        ).toMatchObject({
            variant: 'warning',
            label: 'Brak terminu',
            description: expect.stringContaining(
                'Nikt nie wpisał daty ubezpieczenia OC.',
            ),
        });
    });

    it('reports an expired mandatory paper as a failure, not a warning', () => {
        expect(
            getVehicleNotice(
                vehicle({ inspectionValidUntil: '2026-01-09' }),
                TODAY,
            ),
        ).toMatchObject({
            variant: 'destructive',
            label: 'Termin minął',
            description: expect.stringContaining('Termin przeglądu już minął.'),
        });
    });

    it('agrees the verb with both papers when both have expired', () => {
        expect(
            getVehicleNotice(
                vehicle({
                    inspectionValidUntil: '2026-01-09',
                    insuranceValidUntil: '2025-12-01',
                }),
                TODAY,
            )?.description,
        ).toContain('Terminy przeglądu i ubezpieczenia OC już minęły.');
    });

    it('reports an expired paper and a missing one on the same card', () => {
        const notice = getVehicleNotice(
            vehicle({
                inspectionValidUntil: '2026-01-09',
                insuranceValidUntil: null,
            }),
            TODAY,
        );

        expect(notice?.label).toBe('Termin minął');
        expect(notice?.description).toContain('Termin przeglądu już minął.');
        expect(notice?.description).toContain(
            'Nikt nie wpisał daty ubezpieczenia OC.',
        );
    });

    // Autocasco is not a condition of driving, so an expired one is a row in
    // red and nothing more.
    it('ignores autocasco, which is optional cover', () => {
        expect(
            getVehicleNotice(
                vehicle({ autocascoValidUntil: '2025-01-01' }),
                TODAY,
            ),
        ).toBeNull();
        expect(
            getVehicleNotice(vehicle({ autocascoValidUntil: null }), TODAY),
        ).toBeNull();
    });

    // Booking eligibility follows status alone (SchoolVehicle.save derives
    // is_active from it), so paperwork copy must not imply a block the app
    // does not apply.
    it('never claims the app stops planning on paperwork', () => {
        expect(
            getVehicleNotice(vehicle({ inspectionValidUntil: null }), TODAY)
                ?.description,
        ).toContain(NO_BLOCK);
    });

    it.each([
        ['SERVICE', 'Serwis', 'warning'],
        ['RETIRED', 'Wycofany', 'destructive'],
    ] as const)(
        'answers with the status itself for %s',
        (status, label, variant) => {
            expect(getVehicleNotice(vehicle({ status }), TODAY)).toMatchObject({
                label,
                variant,
            });
        },
    );

    // The status is the answer to "can this car be driven today"; the papers of
    // a car nobody can book are a detail, and the rows still list them.
    it('does not bury a retired car under its paperwork', () => {
        expect(
            getVehicleNotice(
                vehicle({ status: 'RETIRED', inspectionValidUntil: null }),
                TODAY,
            )?.label,
        ).toBe('Wycofany');
    });

    // Same fact, same sentence as VehicleEditForm's STATUS_EFFECT. Two wordings
    // of one rule is how one of them gets corrected later and the other does
    // not.
    it('retires a car in the words the edit form uses', () => {
        expect(
            getVehicleNotice(vehicle({ status: 'RETIRED' }), TODAY)
                ?.description,
        ).toContain(
            'Jazdom już na nim zaplanowanym trzeba ręcznie przypisać inny pojazd.',
        );
    });
});
