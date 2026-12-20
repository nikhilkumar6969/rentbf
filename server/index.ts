import { createApp } from './app';
import { loadConfig } from './config';
import { createStore } from './services/store';

async function main() {
  const config = loadConfig();
  const store = await createStore(config);
  const app = createApp({ store, config });

  const server = app.listen(config.port, () => {
    console.log(
      `[DUOZA] Express API listening on http://localhost:${config.port} (storage=${store.mode})`
    );
  });

  const shutdown = async () => {
    server.close();
    await store.close();
    process.exit(0);
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}

main().catch((err) => {
  console.error('[DUOZA] Failed to start server:', err);
  process.exit(1);
});
