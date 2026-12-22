/**
 * Pins the two places the service names itself at runtime: the `/info`
 * response and the startup log line. Nothing here touches the database or
 * opens the service port.
 */
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { config } from './config.js';
import type { Db } from './db.js';
import type { MsGraphProvider } from './providers/msgraph/types.js';

const SERVICE_NAME = 'amatool-ms-exchange';

afterEach(() => {
  vi.doUnmock('./app.js');
  vi.doUnmock('./db.js');
  vi.doUnmock('./jobs/renewal.js');
  vi.restoreAllMocks();
  vi.resetModules();
});

describe('service name', () => {
  it('is what /info answers', async () => {
    const { createApp } = await import('./app.js');
    const app = createApp({} as Db, {} as MsGraphProvider, async () => undefined);

    const res = await request(app).get('/info').set('Authorization', `Bearer ${config.toolToken}`);

    expect(res.status).toBe(200);
    expect(res.body.name).toBe(SERVICE_NAME);
  });

  it('is in the startup log line', async () => {
    const listen = vi.fn((_port: number, onListening: () => void) => onListening());
    vi.doMock('./app.js', () => ({ createApp: () => ({ listen }) }));
    vi.doMock('./db.js', () => ({ db: {} }));
    vi.doMock('./jobs/renewal.js', () => ({ startRenewalWorker: vi.fn() }));
    const log = vi.spyOn(console, 'log').mockImplementation(() => undefined);

    await import('./index.js');

    expect(listen).toHaveBeenCalledOnce();
    expect(log).toHaveBeenCalledWith(`[ms-exchange] ${SERVICE_NAME} listening on :${config.port}`);
  });
});
