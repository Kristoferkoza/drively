import { ODTJ_CENTERS } from './odtj-center-list';
import { ODTJ_REGISTERS } from './odtj-registers';
import { ODTJ_TOWNS } from './odtj-towns';

// There is no central register: the source is sixteen voivode registers in PDF,
// DOCX, XLS and one HTML table, and five publish none. Read entry by entry: a
// struck-off centre is a sentence in the cell beside the name.

export type Voivodeship =
    | 'dolnoslaskie'
    | 'kujawsko-pomorskie'
    | 'lubelskie'
    | 'lubuskie'
    | 'lodzkie'
    | 'malopolskie'
    | 'mazowieckie'
    | 'opolskie'
    | 'podkarpackie'
    | 'podlaskie'
    | 'pomorskie'
    | 'slaskie'
    | 'swietokrzyskie'
    | 'warminsko-mazurskie'
    | 'wielkopolskie'
    | 'zachodniopomorskie';

export const VOIVODESHIP_NAMES: Record<Voivodeship, string> = {
    dolnoslaskie: 'dolnośląskie',
    'kujawsko-pomorskie': 'kujawsko-pomorskie',
    lubelskie: 'lubelskie',
    lubuskie: 'lubuskie',
    lodzkie: 'łódzkie',
    malopolskie: 'małopolskie',
    mazowieckie: 'mazowieckie',
    opolskie: 'opolskie',
    podkarpackie: 'podkarpackie',
    podlaskie: 'podlaskie',
    pomorskie: 'pomorskie',
    slaskie: 'śląskie',
    swietokrzyskie: 'świętokrzyskie',
    'warminsko-mazurskie': 'warmińsko-mazurskie',
    wielkopolskie: 'wielkopolskie',
    zachodniopomorskie: 'zachodniopomorskie',
};

/** A locality hosting at least one centre, with its map position. */
export interface OdtjTown {
    key: string;
    name: string;
    voivodeship: Voivodeship;
    /** Latitude and longitude, in that order, as Leaflet expects them. */
    position: [number, number];
}

export interface OdtjCenter {
    /** Number in the voivode's register, e.g. "001W". */
    registerNumber: string;
    name: string;
    townKey: string;
}

type OdtjRegisterStatus = 'PUBLISHED' | 'NOT_PUBLISHED';

export interface OdtjRegister {
    voivodeship: Voivodeship;
    status: OdtjRegisterStatus;
    /** The register page, not the file: the file is renamed on every update. */
    url: string;
    /** Null when the office publishes no date; the file's modification date says nothing. */
    asOf: string | null;
}

/** The day this catalogue was read out of the sixteen registers. */
export const ODTJ_COLLECTED_ON = '2026-09-05';

export interface OdtjVoivodeshipGroup {
    voivodeship: Voivodeship;
    name: string;
    register: OdtjRegister;
    towns: { town: OdtjTown; centers: OdtjCenter[] }[];
    centerCount: number;
}

/** One group per voivodeship, in the order the registers are declared. */
export const getOdtjCoverage = (): OdtjVoivodeshipGroup[] =>
    ODTJ_REGISTERS.map((register) => {
        const towns = ODTJ_TOWNS.filter(
            (town) => town.voivodeship === register.voivodeship,
        ).map((town) => ({
            town,
            centers: ODTJ_CENTERS.filter(
                (center) => center.townKey === town.key,
            ),
        }));

        return {
            voivodeship: register.voivodeship,
            name: VOIVODESHIP_NAMES[register.voivodeship],
            register,
            towns,
            centerCount: towns.reduce(
                (total, entry) => total + entry.centers.length,
                0,
            ),
        };
    });

/** One marker per town, carrying the centres that sit in it. */
export const getOdtjMapPoints = (): {
    town: OdtjTown;
    centers: OdtjCenter[];
}[] =>
    ODTJ_TOWNS.map((town) => ({
        town,
        centers: ODTJ_CENTERS.filter((center) => center.townKey === town.key),
    }));
