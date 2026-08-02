import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// L26-DS-06: wykresy — paleta z tokenów w OBU motywach, tekstowy odpowiednik
// danych i rozdzielenie zmierzonego zera od braku danych. Ścieżki literalne
// względem cwd runnera (`apps/web`).
const globalsCss = readFileSync('src/app/globals.css', 'utf8');
const financesChartSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/finanse/components/FinancesChart.tsx',
    'utf8',
);

describe('chart palette', () => {
    it('declares an explicit dark variant for all five series', () => {
        const darkBlock = globalsCss.slice(globalsCss.indexOf('.dark {'));
        for (const index of [1, 2, 3, 4, 5]) {
            assert.ok(
                // eslint-disable-next-line security/detect-non-literal-regexp -- indeks z zamkniętej listy literałów, nie dane zewnętrzne
                new RegExp(`--chart-${index}:\\s*(?:oklch\\(|var\\()`).test(
                    darkBlock,
                ),
                `--chart-${index} bez wariantu ciemnego`,
            );
        }
    });
});

describe('finance chart', () => {
    it('has a text summary and tabular access to the data', () => {
        assert.match(financesChartSource, /Łącznie:/);
        assert.match(financesChartSource, /Dane wykresu \(tabela\)/);
        assert.match(financesChartSource, /<Table>/);
    });

    it('tells a measured zero from missing data (future months excluded)', () => {
        assert.match(financesChartSource, /getMonth\(\) \+ 1/);
        assert.match(financesChartSource, /Zmierzone miesiące/);
    });

    it('records the colourless-series rule for future charts', () => {
        assert.match(financesChartSource, /WCAG 1\.4\.1/);
    });
});
