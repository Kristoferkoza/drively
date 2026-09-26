import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getOpenVehicleUuid,
    getVehicleEditPath,
} from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/searchParams';

const VEHICLE = '11111111-2222-3333-4444-555555555555';
const vehicles = [{ uuid: VEHICLE }, { uuid: 'other-vehicle' }];

describe('vehicle list open parameter', () => {
    it('builds the list path that names the vehicle', () => {
        assert.equal(
            getVehicleEditPath('osk-test', VEHICLE),
            `/szkoly/osk-test/pojazdy?pojazd=${VEHICLE}`,
        );
    });

    it('opens a vehicle the list shows', () => {
        assert.equal(getOpenVehicleUuid(VEHICLE, vehicles), VEHICLE);
    });

    it('opens nothing for a missing, unknown or repeated parameter', () => {
        assert.equal(getOpenVehicleUuid(undefined, vehicles), null);
        assert.equal(getOpenVehicleUuid('unlisted-vehicle', vehicles), null);
        assert.equal(getOpenVehicleUuid([VEHICLE, VEHICLE], vehicles), null);
    });
});
