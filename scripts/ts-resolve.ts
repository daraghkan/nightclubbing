// Lets plain Node run the game's source files, which import each other without the .ts extension
// (Vite resolves those). Use with: node --import ./scripts/ts-resolve.ts <script>

import { registerHooks } from 'node:module';
import type { ResolveFnOutput, ResolveHookContext } from 'node:module';

type NextResolve = (specifier: string, context?: Partial<ResolveHookContext>) => ResolveFnOutput;

registerHooks({
  resolve: (specifier: string, context: ResolveHookContext, nextResolve: NextResolve): ResolveFnOutput => {
    const relative = specifier.startsWith('./') || specifier.startsWith('../');
    const hasExtension = /\.[cm]?[jt]s$/.test(specifier);
    if (relative && !hasExtension) return nextResolve(`${specifier}.ts`, context);
    return nextResolve(specifier, context);
  },
});
