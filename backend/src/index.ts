import { createApp } from './app.js';

const { app, config, catalogProvider, emailProvider } = createApp();

const server = app.listen(config.port, () => {
  console.info(
    `[API] Meridian Catalogue API listening on http://localhost:${config.port}`,
  );
  console.info(
    `[API] Providers -> catalog: ${catalogProvider.name}, email: ${emailProvider.name}`,
  );
});

function shutdown(signal: string): void {
  console.info(`[API] Received ${signal}, shutting down gracefully...`);
  server.close(() => {
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
