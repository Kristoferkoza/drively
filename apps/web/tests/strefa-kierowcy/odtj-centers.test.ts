import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { ODTJ_CENTERS } from '@/app/(public)/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach/lib/odtj-center-list';
import {
    VOIVODESHIP_NAMES,
    getOdtjCoverage,
    getOdtjMapPoints,
} from '@/app/(public)/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach/lib/odtj-centers';
import { ODTJ_REGISTERS } from '@/app/(public)/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach/lib/odtj-registers';
import { ODTJ_TOWNS } from '@/app/(public)/strefa-kierowcy/po-zdaniu/szkolenie-po-12-punktach/lib/odtj-towns';

// Poland's bounding box, the same one the school search map clamps to.
const POLAND_LAT = [48.8, 55.2] as const;
const POLAND_LON = [13.8, 25.5] as const;

describe('ODTJ catalogue', () => {
    it('places every centre in a town the map knows', () => {
        const townKeys = new Set(ODTJ_TOWNS.map((town) => town.key));

        for (const center of ODTJ_CENTERS) {
            assert.equal(
                townKeys.has(center.townKey),
                true,
                `${center.registerNumber} points at an unknown town: ${center.townKey}`,
            );
        }
    });

    it('gives every town at least one centre', () => {
        // A town with none would draw a marker whose tooltip is empty.
        for (const { town, centers } of getOdtjMapPoints()) {
            assert.equal(centers.length > 0, true, town.key);
        }
    });

    it('keeps register numbers unique within a voivodeship', () => {
        const seen = new Map<string, string>();

        for (const center of ODTJ_CENTERS) {
            const town = ODTJ_TOWNS.find(
                (entry) => entry.key === center.townKey,
            );
            const key = `${town?.voivodeship}/${center.registerNumber}`;
            assert.equal(
                seen.has(key),
                false,
                `duplicate register number ${key} (${center.name} and ${seen.get(key)})`,
            );
            seen.set(key, center.name);
        }
    });

    it('covers all sixteen voivodeships exactly once', () => {
        const listed = ODTJ_REGISTERS.map((register) => register.voivodeship);
        const named = Object.keys(VOIVODESHIP_NAMES);

        assert.equal(named.length, 16);
        assert.equal(listed.length, 16);
        assert.deepEqual([...listed].sort(), [...named].sort());
    });

    it('claims no centres where the office publishes no register', () => {
        // The distinction the page is built on: "no centre here" and "we cannot
        // find out" are different answers, and only one of them is ours to give.
        for (const group of getOdtjCoverage()) {
            if (group.register.status !== 'NOT_PUBLISHED') continue;

            assert.equal(group.centerCount, 0, group.voivodeship);
            assert.equal(group.towns.length, 0, group.voivodeship);
            assert.equal(group.register.asOf, null, group.voivodeship);
        }
    });

    it('finds at least one centre wherever a register is published', () => {
        for (const group of getOdtjCoverage()) {
            if (group.register.status !== 'PUBLISHED') continue;

            assert.equal(group.centerCount > 0, true, group.voivodeship);
        }
    });

    it('states the register date as a calendar date or not at all', () => {
        for (const register of ODTJ_REGISTERS) {
            if (register.asOf === null) continue;

            assert.match(register.asOf, /^\d{4}-\d{2}-\d{2}$/);
            assert.equal(
                Number.isNaN(new Date(register.asOf).getTime()),
                false,
                register.voivodeship,
            );
        }
    });

    it('puts every town inside Poland', () => {
        for (const town of ODTJ_TOWNS) {
            const [lat, lon] = town.position;

            assert.equal(
                lat >= POLAND_LAT[0] && lat <= POLAND_LAT[1],
                true,
                `${town.key} latitude ${lat}`,
            );
            assert.equal(
                lon >= POLAND_LON[0] && lon <= POLAND_LON[1],
                true,
                `${town.key} longitude ${lon}`,
            );
        }
    });

    it('counts the same centres in the groups and in the flat list', () => {
        const grouped = getOdtjCoverage().reduce(
            (total, group) => total + group.centerCount,
            0,
        );

        assert.equal(grouped, ODTJ_CENTERS.length);
    });
});
