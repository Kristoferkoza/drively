import { execFileSync } from 'node:child_process';
import {
    mkdirSync,
    readdirSync,
    readFileSync,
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

    return readdirSync(directory).flatMap((entry) => {
        const fullPath = path.join(directory, entry);
        const stat = statSync(fullPath);

        return stat.isDirectory() ? walkFiles(fullPath) : [fullPath];
    });
};

const resolveAliasImport = (fromFile, aliasTarget) => {
    const absoluteTarget = path.join(compiledSrcDir, `${aliasTarget}.js`);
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

const tscCommand = process.platform === 'win32' ? 'tsc.cmd' : 'tsc';

execFileSync(tscCommand, ['-p', 'tsconfig.test.json'], {
    cwd: rootDir,
    stdio: 'inherit',
});

rewritePathAliases();

const testFiles = findTestFiles();

if (testFiles.length === 0) {
    throw new Error('No compiled unit test files found.');
}

execFileSync(process.execPath, ['--test', ...testFiles], {
    cwd: rootDir,
    stdio: 'inherit',
});
