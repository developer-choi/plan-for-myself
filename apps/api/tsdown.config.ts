import {defineConfig} from 'tsdown';

export default defineConfig({
  entry: ['src/main.ts', 'src/migrate.ts', 'src/vercel.ts'],
  format: 'esm',
  platform: 'node',
  sourcemap: true,
  /*
   * shared는 빌드 없는 TS 원본이라 번들에 넣어야 node가 실행할 수 있다.
   * @nestjs/throttler는 CommonJS라 ESM 전용인 @nestjs/common·core를 require한다. Vercel 함수 런처는 이 require(esm)을 ERR_REQUIRE_ESM으로 막으므로, throttler를 번들에 넣고 그 require를 ESM 재수출 모듈로 바꾼다
   */
  deps: {alwaysBundle: [/^@plan-for-myself\/shared/, /^@nestjs\/throttler/], onlyBundle: ['@nestjs/throttler']},
  plugins: [esmReexportForCjsRequire('@nestjs/throttler', ['@nestjs/common', '@nestjs/core'])],
  inputOptions: (options) => ({
    ...options,
    onLog(level, log, defaultHandler) {
      const handle: typeof defaultHandler = (handledLevel, handledLog) => {
        const isUseClientDirectiveWarning =
          handledLevel === 'warn' && typeof handledLog !== 'string' && handledLog.code === 'MODULE_LEVEL_DIRECTIVE';
        if (isUseClientDirectiveWarning) {
          defaultHandler('error', handledLog);
          return;
        }
        defaultHandler(handledLevel, handledLog);
      };
      if (options.onLog) {
        options.onLog(level, log, handle);
        return;
      }
      handle(level, log);
    },
  }),
  copy: ['src/db/migrations'],
});

/* importerPackage 안의 CommonJS가 require하는 targets를 `export * from` 한 줄짜리 가상 ESM 모듈로 돌린다. 번들러가 그 모듈을 내부 모듈로 감싸 require 대신 정적 import를 남긴다 */
function esmReexportForCjsRequire(importerPackage: string, targets: string[]) {
  const prefix = '\0esm-reexport:';
  const importerPath = `/node_modules/${importerPackage}/`;
  return {
    name: 'esm-reexport-for-cjs-require',
    /* tsdown의 deps 플러그인이 먼저 external로 정하지 않게 앞에서 가로챈다 */
    resolveId: {
      order: 'pre' as const,
      handler(id: string, importer: string | undefined) {
        const fromImporterPackage = importer?.replaceAll('\\', '/').includes(importerPath) ?? false;
        return fromImporterPackage && targets.includes(id) ? prefix + id : null;
      },
    },
    load(id: string) {
      return id.startsWith(prefix) ? `export * from '${id.slice(prefix.length)}';` : null;
    },
  };
}
