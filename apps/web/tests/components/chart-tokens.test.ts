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

describe('paleta wykresów', () => {
    it('ma jawny wariant ciemny dla wszystkich pięciu serii', () => {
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

describe('wykres finansów', () => {
    it('ma tekstowe podsumowanie i tabelaryczny dostęp do danych', () => {
        assert.match(financesChartSource, /Łącznie:/);
        assert.match(financesChartSource, /Dane wykresu \(tabela\)/);
        assert.match(financesChartSource, /<Table>/);
    });

    it('odróżnia zmierzone zero od braku danych (przyszłe miesiące poza)', () => {
        assert.match(financesChartSource, /getMonth\(\) \+ 1/);
        assert.match(financesChartSource, /Zmierzone miesiące/);
    });

    it('zapisuje regułę serii bez koloru dla przyszłych wykresów', () => {
        assert.match(financesChartSource, /WCAG 1\.4\.1/);
    });
});
