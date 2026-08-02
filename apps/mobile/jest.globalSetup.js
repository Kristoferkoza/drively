// L26-MOB-B01: the suite runs on a clock that is not Warsaw.
//
// Setting `process.env.TZ` inside a test file is too late - Node has already
// resolved the zone by then, and every timezone assertion would quietly pass on
// a machine that happens to be in Warsaw. Set here, before the workers start,
// it reaches them at boot and the date tests measure what they claim to.
//
// New York rather than UTC on purpose: it is west of Warsaw, so a fallback to
// device time moves the calendar day backwards as well as the hour, which is the
// failure the agenda header hides.
module.exports = async () => {
    process.env.TZ = 'America/New_York';
};
