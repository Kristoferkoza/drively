import { execFileSync } from 'node:child_process';
import {
    mkdirSync,
    readFileSync,
    readdirSync,
    rmSync,
    statSync,
    writeFileSync,
} from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(scriptDir, '..');
const outDir = path.join(rootDir, '.tmp', 'unit-tests');
const compiledSrcDir = path.join(outDir, 'src');

const toPosixPath = (value) => value.split(path.sep).join('/');

const walkFiles = (directory) => {
    if (!statSync(directory, { throwIfNoEntry: false })?.isDirectory()) {
        return [];
    }

    return readdirSync(directory, { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile())
        .map((entry) => path.join(entry.parentPath, entry.name));
};

const getCompiledAliasTarget = (aliasTarget) => {
    const fileTarget = path.join(compiledSrcDir, `${aliasTarget}.js`);

    if (statSync(fileTarget, { throwIfNoEntry: false })?.isFile()) {
        return fileTarget;
    }

    const indexTarget = path.join(compiledSrcDir, aliasTarget, 'index.js');

    if (statSync(indexTarget, { throwIfNoEntry: false })?.isFile()) {
        return indexTarget;
    }

    return fileTarget;
};

const resolveAliasImport = (fromFile, aliasTarget) => {
    const absoluteTarget = getCompiledAliasTarget(aliasTarget);
    let relativeTarget = toPosixPath(
        path.relative(path.dirname(fromFile), absoluteTarget),
    );

    if (!relativeTarget.startsWith('.')) {
        relativeTarget = `./${relativeTarget}`;
    }

    return relativeTarget;
};

const rewritePathAliases = () => {
    walkFiles(outDir)
        .filter((filePath) => filePath.endsWith('.js'))
        .forEach((filePath) => {
            const source = readFileSync(filePath, 'utf8');
            const rewritten = source.replace(
                /require\((['"])@\/([^'"]+)\1\)/g,
                (_match, quote, aliasTarget) =>
                    `require(${quote}${resolveAliasImport(filePath, aliasTarget)}${quote})`,
            );

            if (rewritten !== source) {
                writeFileSync(filePath, rewritten);
            }
        });
};

const findTestFiles = () =>
    walkFiles(outDir)
        .filter((filePath) => filePath.endsWith('.test.js'))
        .sort();

rmSync(outDir, { recursive: true, force: true });
mkdirSync(outDir, { recursive: true });

const tscBinPath = path.join(
    rootDir,
    'node_modules',
    'typescript',
    'bin',
    'tsc',
);

execFileSync(process.execPath, [tscBinPath, '-p', 'tsconfig.test.json'], {
    cwd: rootDir,
    stdio: 'inherit',
});

rewritePathAliases();

if (findTestFiles().length === 0) {
    throw new Error('No compiled unit test files found.');
}

// A glob, not the file list: the list outgrows the Windows command line limit.
const testGlob = `${toPosixPath(path.relative(rootDir, outDir))}/**/*.test.js`;

// Source maps turn the report's compiled `.tmp` paths back into `src/**/*.ts`.
const coverageArgs = process.argv.includes('--coverage')
    ? ['--enable-source-maps', '--experimental-test-coverage']
    : [];

execFileSync(process.execPath, [...coverageArgs, '--test', testGlob], {
    cwd: rootDir,
    stdio: 'inherit',
});
