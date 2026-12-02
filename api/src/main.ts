// rigor: small (leaf worker under repo-root .rigor.md)
import { pathToFileURL } from 'node:url';
import { parseApiEnv } from './config/env.js';
import { buildApiServer } from './server.js';

export const API_SERVICE_NAME = '@tvastar/api' as const;
export { buildApiServer, type BuildApiServerOptions, type BuiltApiServer } from './server.js';
export { parseApiEnv, type ApiEnv } from './config/env.js';

export async function startApiProcess(): Promise<void> {
  const env = parseApiEnv(process.env, {
    exitOnError: true,
    logger: (payload) => {
      process.stderr.write(`${JSON.stringify({ service: API_SERVICE_NAME, ...payload })}\n`);
    },
  });

  const built = await buildApiServer({ env });
  let shuttingDown = false;

  const shutdown = async (signal: string) => {
    if (shuttingDown) return;
    shuttingDown = true;
    built.app.log.info({ signal }, 'Gracefully draining @tvastar/api HTTP server');
    try {
      await built.app.close();
      process.exit(0);
    } catch (err) {
      built.app.log.error({ err }, 'Error while closing @tvastar/api server');
      process.exit(1);
    }
  };

  process.once('SIGTERM', () => void shutdown('SIGTERM'));
  process.once('SIGINT', () => void shutdown('SIGINT'));

  await built.app.listen({ host: env.host, port: env.port });
}

const isDirectEntry =
  process.argv[1] !== undefined && import.meta.url === pathToFileURL(process.argv[1]).href;

if (isDirectEntry) {
  startApiProcess().catch((err) => {
    process.stderr.write(
      `${JSON.stringify({
        service: API_SERVICE_NAME,
        fatal: err instanceof Error ? err.message : String(err),
      })}\n`,
    );
    process.exit(1);
  });
}
