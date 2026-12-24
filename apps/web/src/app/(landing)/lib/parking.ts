export interface CarPose {
    x: number;
    y: number;
    /** Degrees, clockwise, 0 when the car points right. */
    angle: number;
}

export const PARKING_SPOT: CarPose = { x: 760, y: 206, angle: 0 };
/** The cars on both sides of the gap stand 575 and 950 along the kerb. */
export const PARKED_CARS = [120, 310, 575, 950, 1110, 1300];

const LANE = 136;
const ENTRY = -120;
/** From the middle of the car back to the rear axle, the point that follows the curve. */
const REAR_AXLE = 38;
const TURN_RADIUS = 130;
const SHIFT = PARKING_SPOT.y - LANE;
/** Two equal arcs, full lock one way and then the other, cover the sideways shift. */
const TURN = Math.acos(1 - SHIFT / (2 * TURN_RADIUS));
const ALONGSIDE = PARKING_SPOT.x + 2 * TURN_RADIUS * Math.sin(TURN);
const FORWARD_UNTIL = 0.45;

const reversePose = (part: number): CarPose => {
    const travelled = (1 - part) * 2 * TURN;
    const inFirstArc = travelled > TURN;
    const heading = inFirstArc ? 2 * TURN - travelled : travelled;
    const along = TURN_RADIUS * Math.sin(heading);
    const across = TURN_RADIUS * (1 - Math.cos(heading));

    const axleX = inFirstArc ? 2 * TURN_RADIUS * Math.sin(TURN) - along : along;
    const axleY = inFirstArc ? SHIFT - across : across;

    return {
        x: PARKING_SPOT.x - REAR_AXLE + axleX + REAR_AXLE * Math.cos(heading),
        y: PARKING_SPOT.y - axleY - REAR_AXLE * Math.sin(heading),
        angle: (-heading * 180) / Math.PI,
    };
};

/** Where the car is while the strip scrolls in: past the gap first, then back into it. */
export const getParkingPose = (progress: number): CarPose => {
    if (progress < FORWARD_UNTIL) {
        const part = progress / FORWARD_UNTIL;
        const eased = 1 - (1 - part) ** 2;
        return { x: ENTRY + (ALONGSIDE - ENTRY) * eased, y: LANE, angle: 0 };
    }

    const part = (progress - FORWARD_UNTIL) / (1 - FORWARD_UNTIL);
    return reversePose(part * part * (3 - 2 * part));
};
