/**
 * Ambient shim for the isolated unit-test tsconfig (framework-free, excludes
 * Next.js globals). `dashboard.ts`'s `import type` chain transitively reaches
 * `@/server`, which references Next's ambient `NextFetchRequestConfig`. Fills
 * just that one global so the project type-checks; type-only, no runtime effect.
 */
interface NextFetchRequestConfig {
    revalidate?: number | false;
    tags?: string[];
}
