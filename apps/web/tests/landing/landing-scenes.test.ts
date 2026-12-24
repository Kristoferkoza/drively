import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    INSTRUCTOR_SIGNS_AT,
    LEARNER_SIGNS_AT,
} from '@/app/(landing)/lib/lesson';
import {
    PARKED_CARS,
    PARKING_SPOT,
    getParkingPose,
    type CarPose,
} from '@/app/(landing)/lib/parking';
import { getRelayFrame } from '@/app/(landing)/lib/relay';

const positions = Array.from({ length: 201 }, (_, index) => index / 200);

const HALF_LENGTH = 62;
const HALF_WIDTH = 27;
const KERB = 240;

const corners = ({ x, y, angle }: CarPose) => {
    const cos = Math.cos((angle * Math.PI) / 180);
    const sin = Math.sin((angle * Math.PI) / 180);
    return [
        [HALF_LENGTH, HALF_WIDTH],
        [HALF_LENGTH, -HALF_WIDTH],
        [-HALF_LENGTH, -HALF_WIDTH],
        [-HALF_LENGTH, HALF_WIDTH],
    ].map(([along = 0, across = 0]) => ({
        x: x + along * cos - across * sin,
        y: y + along * sin + across * cos,
    }));
};

/** Two cars are apart when some side of either one separates them. */
const areApart = (first: CarPose, second: CarPose) =>
    [first, second].some(({ angle }) =>
        [angle, angle + 90].some((direction) => {
            const cos = Math.cos((direction * Math.PI) / 180);
            const sin = Math.sin((direction * Math.PI) / 180);
            const [a, b] = [first, second].map((car) =>
                corners(car).map((corner) => corner.x * cos + corner.y * sin),
            );
            if (!a || !b) return false;
            return (
                Math.max(...a) < Math.min(...b) ||
                Math.max(...b) < Math.min(...a)
            );
        }),
    );

describe('the parking strip', () => {
    it('ends in the spot, level with the kerb', () => {
        const { x, y, angle } = getParkingPose(1);

        assert.ok(Math.abs(x - PARKING_SPOT.x) < 0.001);
        assert.ok(Math.abs(y - PARKING_SPOT.y) < 0.001);
        assert.ok(Math.abs(angle) < 0.001);
    });

    it('touches neither the parked cars nor the kerb on the way', () => {
        for (const progress of positions) {
            const car = getParkingPose(progress);
            for (const x of PARKED_CARS) {
                assert.ok(
                    areApart(car, { x, y: PARKING_SPOT.y, angle: 0 }),
                    `hits the car at ${x} when progress is ${progress}`,
                );
            }
            assert.ok(corners(car).every((corner) => corner.y < KERB));
        }
    });

    it('moves without jumps', () => {
        positions.slice(1).forEach((progress, index) => {
            const before = getParkingPose(positions[index] ?? 0);
            const after = getParkingPose(progress);
            assert.ok(Math.hypot(after.x - before.x, after.y - before.y) < 30);
        });
    });
});

describe('the lesson relay', () => {
    it('never goes back while the page scrolls down', () => {
        const frames = positions.map(getRelayFrame);

        frames.slice(1).forEach((frame, index) => {
            const previous = frames[index];
            assert.ok(previous);
            assert.ok(frame.minute >= previous.minute);
            assert.ok(frame.step >= previous.step);
            assert.ok(frame.pan >= previous.pan);
        });
        assert.deepEqual(frames.at(-1), { step: 2, minute: 5, pan: 2 });
    });

    it('shows each signature while its signer still holds the phone', () => {
        const signedAt = (minute: number) =>
            positions
                .map(getRelayFrame)
                .find((frame) => frame.minute === minute);

        assert.equal(signedAt(INSTRUCTOR_SIGNS_AT)?.step, 0);
        assert.equal(signedAt(LEARNER_SIGNS_AT)?.step, 1);
    });
});
