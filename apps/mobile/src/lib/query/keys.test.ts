import { keys } from './keys';

type KeyPart = string | number | boolean | undefined;
type Key = readonly KeyPart[];

// One sample argument per parameter type is enough: the shape of a key does
// not depend on the value, only on which factory produced it.
const SAMPLE_ARGS: KeyPart[] = ['a', 'b', 'c', 'd'];

const keysOfDomain = (domain: Record<string, unknown>): [string, Key][] =>
    Object.entries(domain).map(([name, entry]) => [
        name,
        typeof entry === 'function'
            ? (entry as (...args: KeyPart[]) => Key)(...SAMPLE_ARGS)
            : (entry as Key),
    ]);

describe('query key factory', () => {
    const domains = Object.entries(keys) as [string, Record<string, unknown>][];

    test('every domain has a one-segment all key', () => {
        for (const [name, domain] of domains) {
            expect({ name, all: domain.all }).toEqual({
                name,
                all: [expect.any(String)],
            });
        }
    });

    test('every key of a domain begins with the domain all key', () => {
        for (const [name, domain] of domains) {
            const [root] = domain.all as Key;
            for (const [entry, key] of keysOfDomain(domain)) {
                expect({ domain: name, entry, first: key[0] }).toEqual({
                    domain: name,
                    entry,
                    first: root,
                });
            }
        }
    });

    test('no two domains share a root', () => {
        const roots = domains.map(([, domain]) => (domain.all as Key)[0]);
        expect(new Set(roots).size).toBe(roots.length);
    });

    test('a list key refines its domain rather than another one', () => {
        expect(keys.vehicles.detail('s', 'v')).toEqual([
            'school-vehicles',
            's',
            'v',
        ]);
        expect(keys.theory.summary('B')).toEqual(['theory', 'summary', 'B']);
    });
});
