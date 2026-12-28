import type { FullConfig } from '@playwright/test';
import { preview } from 'vite';

// Keep the static test server in-process so Windows never leaves a preview lock behind.
export default async function startPreview(config: FullConfig) {
  const { hostname, port } = new URL(config.projects[0].use.baseURL!);
  const server = await preview({
    configFile: false,
    preview: { host: hostname, port: Number(port), strictPort: true },
  });
  return () => server.close();
}
