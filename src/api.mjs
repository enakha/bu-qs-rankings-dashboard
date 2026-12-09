
import { RequestError } from './store.mjs';

export function routeApi(store, method, path, body, token) {
  const account = store.session(token);
  if (method === 'GET' && path === '/api/bootstrap') return { data: { ...store.catalog(), account } };
  if (method === 'POST' && path === '/api/session') {
    const session = store.signIn(body, token);
    return { data: { account: session.account }, token: session.token };
  }
  if (method === 'POST' && path === '/api/logout') {
    store.signOut(token);
    return { data: { account: null }, clearToken: true };
  }
  if (!account) throw new RequestError(401, 'Please sign in first.');
  const edition = path.match(/^\/api\/rankings\/(\d+)$/);
  const trend = path.match(/^\/api\/trends\/([A-Z]+)$/);
  const submission = path.match(/^\/api\/submissions\/([A-Za-z0-9-]+)\/resubmit$/);
  const review = path.match(/^\/api\/review\/([A-Za-z0-9-]+)$/);
  const coverage = path.match(/^\/api\/coverage\/(\d+)$/);
  if (method === 'GET' && edition) return { data: store.edition(Number(edition[1])) };
  if (method === 'POST' && edition) return { data: store.saveEdition(account, Number(edition[1]), body) };
  if (method === 'GET' && coverage) return { data: store.coverage(Number(coverage[1])) };
  if (method === 'GET' && trend) return { data: store.trend(trend[1]) };
  if (method === 'GET' && path === '/api/dashboard') return { data: store.dashboard(account) };
  if (method === 'GET' && path === '/api/submissions') return { data: store.list(account) };
  if (method === 'POST' && path === '/api/submissions') return { status: 201, data: store.submit(account, body) };
  if (method === 'POST' && submission) return { data: store.submit(account, body, submission[1]) };
  if (method === 'GET' && path === '/api/review') return { data: store.list(account, true) };
  if (method === 'POST' && review) return { data: store.review(account, review[1], body) };
  throw new RequestError(404, 'API route was not found.');
}

