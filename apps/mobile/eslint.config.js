// https://docs.expo.dev/guides/using-eslint/
//
// The `check` target deliberately does NOT depend on lint yet, and neither does
// the mobile CI job: the first run found four real React findings in exam and
// school-switching logic (react-hooks/set-state-in-effect x3 and
// react-hooks/refs). They are genuine, not noise, and fixing them changes
// runtime behaviour that needs verifying on a device. Wire lint into `check`
// and CI once they are fixed — silencing the rules here instead would waste the
// only tool that found them.
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
    expoConfig,
    {
        ignores: ['dist/*', '.expo/*', 'coverage/*'],
    },
]);
