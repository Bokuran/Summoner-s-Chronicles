// Dependency-free project quality gate, apart from the existing pinned TypeScript.
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const ts = require(process.env.CARD_GAME_TYPESCRIPT || 'typescript');
const root = fileURLToPath(new URL('../', import.meta.url));
const printer = ts.createPrinter({ newLine: ts.NewLineKind.LineFeed });
const parse = (file, source) => ts.createSourceFile(file, source, ts.ScriptTarget.Latest, true);

export function formatTypeScript(file, source) {
    // Only non-JSX game/audio modules: the printer may change JSX whitespace.
    for (let pass = 0; pass < 8; pass++) {
        const next = printer.printFile(parse(file, source));
        if (next === source) return next;
        source = next;
    }
    throw new Error(`Non-idempotent formatter: ${file}`);
}

export function runtimeFingerprint(file, source) {
    const emitted = ts.transpileModule(source, {
        fileName: file,
        compilerOptions: {
            target: ts.ScriptTarget.ES2022,
            module: ts.ModuleKind.ESNext,
            removeComments: true,
            useDefineForClassFields: true,
        },
    }).outputText;
    const parsed = parse(file.replace(/\.ts$/, '.js'), emitted);
    // Compare the entire emitted syntax tree, including literal/token text, not spacing.
    const fingerprint = node => {
        const children = node.getChildren(parsed);
        return [node.kind, children.length ? children.map(fingerprint) : node.getText(parsed)];
    };
    return JSON.stringify(fingerprint(parsed));
}

function filesIn(directory) {
    return readdirSync(directory, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name)).flatMap(entry => {
        const path = join(directory, entry.name);
        return entry.isDirectory() ? filesIn(path) : [path];
    });
}

function run(write) {
    const files = filesIn(join(root, 'src')).filter(file => /\.tsx?$/.test(file));
    const core = files.filter(file => /^(game|audio)[\\/]/.test(relative(join(root, 'src'), file)) && file.endsWith('.ts'));
    if (!files.length || !core.length) throw new Error('No source files found');
    const diagnostics = [];
    const edits = [];
    for (const file of [...files, join(root, 'vite.config.ts')]) {
        const source = readFileSync(file, 'utf8');
        diagnostics.push(...parse(file, source).parseDiagnostics);
    }
    for (const file of core) {
        const source = readFileSync(file, 'utf8');
        const formatted = formatTypeScript(file, source);
        if (runtimeFingerprint(file, source) !== runtimeFingerprint(file, formatted)) {
            throw new Error(`Formatter would change emitted JavaScript: ${relative(root, file)}`);
        }
        if (source !== formatted) edits.push({ file, formatted });
    }
    // Keep the clean core independent of React, Vite and Three.js declarations.
    // verbatimModuleSyntax catches type-only imports mistakenly written as runtime imports.
    const program = ts.createProgram(core, {
        target: ts.ScriptTarget.ES2022,
        module: ts.ModuleKind.ESNext,
        moduleResolution: ts.ModuleResolutionKind.Bundler,
        strict: true,
        noUnusedLocals: true,
        noUnusedParameters: true,
        noImplicitOverride: true,
        noEmit: true,
        allowImportingTsExtensions: true,
        verbatimModuleSyntax: true,
        isolatedModules: true,
        skipLibCheck: true,
        types: [],
    });
    diagnostics.push(...ts.getPreEmitDiagnostics(program));
    if (diagnostics.length) {
        console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, {
            getCurrentDirectory: () => root,
            getCanonicalFileName: file => file,
            getNewLine: () => '\n',
        }));
        process.exitCode = 1;
        return;
    }
    if (write) {
        for (const edit of edits) writeFileSync(edit.file, edit.formatted);
    } else if (edits.length) {
        for (const edit of edits) console.error(`Needs formatting: ${relative(root, edit.file)}`);
        process.exitCode = 1;
        return;
    }
    console.log(`Syntax: ${files.length + 1}; strict core/audio: ${core.length}; formatted: ${write ? edits.length : 0}; quality gate passed.`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    const args = process.argv.slice(2);
    if (args.length > 1 || (args.length && args[0] !== '--write')) throw new Error('Usage: node scripts/quality.mjs [--write]');
    run(args.includes('--write'));
}
