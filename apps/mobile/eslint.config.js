// https://docs.expo.dev/guides/using-eslint/
//
// The `check` target deliberately does NOT depend on lint yet: the run reports
// real React findings in exam, payment, slot and school-switching logic, and
// fixing them changes runtime behaviour that needs verifying on a device.
// Run `pnpm nx lint mobile` for the current list rather than trusting a count
// written here: the number in this comment drifted from four to seven without
// anyone noticing, which is what a frozen count does. Wire lint into `check`
// once the findings are fixed. Silencing the rules here instead would waste the
// only tool that found them.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
    expoConfig,
    {
        ignores: ['dist/*', '.expo/*', 'coverage/*'],
    },
]);
