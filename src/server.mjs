
import express from 'express';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { openStore, RequestError } from './store.mjs';
import { routeApi } from './api.mjs';

export function startServer({ file = process.env.QS_DB ?? 'data/qs.sqlite', port = Number(process.env.PORT ?? 4173) } = {}) {
  const store = openStore(file);
  const app = express();
  app.disable('x-powered-by');
  app.use('/api', express.json({ limit: '16kb' }));
  app.use('/api', (req, res) => {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'POST' && !req.is('application/json')) {
      return res.status(415).json({ error: 'Send an application/json request.' });
    }
    const token = req.get('cookie')?.match(/(?:^|;\s*)qs_session=([a-f0-9-]{36})(?:;|$)/)?.[1];
    try {
      const result = routeApi(store, req.method, '/api' + req.path, req.body, token);
      if (result.clearToken) res.clearCookie('qs_session', { httpOnly: true, sameSite: 'strict', path: '/' });
      if (result.token) res.cookie('qs_session', result.token, { httpOnly: true, sameSite: 'strict', maxAge: 28800000, path: '/' });
      return res.status(result.status ?? 200).json(result.data);
    } catch (error) {
      if (error instanceof RequestError) return res.status(error.status).json({ error: error.message });
      console.error(error);
      return res.status(500).json({ error: 'The request could not be completed.' });
    }
  });
  app.use(express.static(resolve('dist')));
  app.use((error, req, res, next) => {
    if (error.status === 400 || error.status === 413) return res.status(error.status).json({ error: 'Invalid or oversized JSON request.' });
    return next(error);
  });
  const server = app.listen(port, '127.0.0.1', () => console.log('BU QS portal: http://127.0.0.1:' + server.address().port));
  server.on('close', () => store.close());
  return server;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) startServer();
