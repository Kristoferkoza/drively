/**
 * The one Next global (`NextFetchRequestConfig`) that the framework-free test tsconfig
 * reaches through `@/server`; type-only, no runtime effect.
 */
interface NextFetchRequestConfig {
    revalidate?: number | false;
    tags?: string[];
}
