
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { test } from 'node:test';
import { openStore } from '../src/store.mjs';
import { routeApi } from '../src/api.mjs';
import { chartSegments } from '../src/chart.mjs';
import { accounts, DEMO_PASSWORD } from '../data/seed.mjs';

const data = { edition: 2026, indicator: 'FSR', value: 0, unit: 'staff', evidence: 'Fictional Registrar extract T-01' };
const credentials = id => ({ email: accounts.find(account => account.id === id).email, password: DEMO_PASSWORD });
const status = (expected, action) => assert.throws(action, error => error.status === expected);

function fixture(run) {
  const folder = mkdtempSync(join(tmpdir(), 'bu-qs-test-'));
  const file = join(folder, 'test.sqlite');
  let store = openStore(file);
  const call = (method, path, body, token) => routeApi(store, method, '/api' + path, body, token);
  const login = (account, token) => call('POST', '/session', credentials(account), token).token;
  const restart = () => { store.close(); store = openStore(file); };
  try { run({ call, login, restart }); }
  finally { store.close(); rmSync(folder, { recursive:true, force:true }); }
}

test('V01 — two ranking editions preserve their bands and sample sources', () => fixture(({ call, login }) => {
  const viewer = login('manager');
  const first = call('GET', '/rankings/2023', null, viewer).data;
  const second = call('GET', '/rankings/2026', null, viewer).data;
  assert.equal(first.rank, '1201–1400');
  assert.equal(second.rank, '801–850');
  assert.equal(first.sample, true);
  assert.match(second.source, /Fictional.*2026/);
}));

test('V02 — zero is distinct from unavailable and the chart has a gap', () => fixture(({ call, login }) => {
  const viewer = login('manager');
  const points = call('GET', '/trends/CPF', null, viewer).data;
  assert.deepEqual(points.map(point => point.score), [0,null,29,34]);
  assert.deepEqual(chartSegments(points).map(segment => segment.map(point => point.year)), [[2023],[2025,2026]]);
  assert.equal(call('GET', '/rankings/2023', null, viewer).data.scores.find(score => score.indicator === 'CPF').score, 0);
  assert.equal(call('GET', '/rankings/2024', null, viewer).data.scores.find(score => score.indicator === 'CPF').score, null);
}));

test('V03 — rejects invalid numbers, blank evidence and invalid edition', () => fixture(({ call, login }) => {
  const focal = login('registrar');
  for (const invalid of [{ value:-1 },{ value:'' },{ value:Infinity },{ evidence:'  ' },{ edition:1900 },{ unit:'' }]) {
    status(400, () => call('POST', '/submissions', { ...data, ...invalid }, focal));
  }
}));

test('V04 — session isolation, ownership and role checks', () => fixture(({ call, login }) => {
  status(401, () => call('GET', '/rankings/2026'));
  // UC07 sign-in: wrong password and unknown email are both 401 with one message; a
  // blank field or the old account-id-only request is 400; e-mail case is ignored.
  const wrong = () => call('POST', '/session', { email: 'registrar@qs-demo.example', password: 'wrong' });
  status(401, wrong);
  assert.throws(wrong, error => error.message === 'Email or password is incorrect.');
  assert.throws(() => call('POST', '/session', { email: 'nobody@qs-demo.example', password: DEMO_PASSWORD }), error => error.status === 401 && error.message === 'Email or password is incorrect.');
  status(400, () => call('POST', '/session', { email: 'registrar@qs-demo.example', password: '' }));
  status(400, () => call('POST', '/session', { account: 'registrar' }));
  assert.equal(call('POST', '/session', { email: ' Registrar@QS-Demo.example ', password: DEMO_PASSWORD }).data.account.id, 'registrar');
  const registrar = login('registrar');
  const other = login('oric');
  const viewer = login('manager');
  const coordinator = login('coordinator');
  const created = call('POST', '/submissions', { ...data, office:'ORIC', role:'coordinator' }, registrar).data;
  assert.equal(created.office, 'Registrar');
  assert.deepEqual(call('GET', '/submissions', null, other).data, []);
  status(403, () => call('GET', '/submissions', null, viewer));
  status(403, () => call('POST', '/submissions', data, viewer));
  status(403, () => call('GET', '/review', null, viewer));
  status(403, () => call('POST', '/review/' + created.id, { decision:'Approved' }, viewer));
  status(403, () => call('POST', '/review/' + created.id, { decision:'Approved' }, registrar));
  status(403, () => call('POST', '/submissions', data, coordinator));
  call('POST', '/review/' + created.id, { decision:'Returned', note:'Add reporting period' }, coordinator);
  status(404, () => call('POST', '/submissions/' + created.id + '/resubmit', data, other));
  const rotated = login('manager', registrar);
  status(401, () => call('GET', '/rankings/2026', null, registrar));
  assert.equal(call('GET', '/rankings/2026', null, rotated).data.year, 2026);
}));

test('V05 — complete return and resubmit workflow, audit history, repeat rejection and restart', () => fixture(({ call, login, restart }) => {
  const focal = login('registrar');
  const coordinator = login('coordinator');
  const before = call('GET', '/rankings/2026', null, focal).data;
  const { status: createdStatus, data: created } = call('POST', '/submissions', data, focal);
  assert.equal(createdStatus, 201);
  assert.equal(created.status, 'Submitted');
  const review = '/review/' + created.id;
  const resubmit = '/submissions/' + created.id + '/resubmit';
  status(409, () => call('POST', resubmit, data, focal));
  status(400, () => call('POST', review, { decision:'Returned', note:'  ' }, coordinator));
  assert.equal(call('POST', review, { decision:'Returned', note:'Confirm revised source' }, coordinator).data.status, 'Returned');
  assert.equal(call('POST', resubmit, { ...data, value: 14, evidence:'Fictional revised source T-02' }, focal).data.status, 'Resubmitted');
  assert.equal(call('POST', review, { decision:'Approved' }, coordinator).data.status, 'Approved');
  status(409, () => call('POST', review, { decision:'Approved' }, coordinator));
  const direct = call('POST', '/submissions', data, focal).data;
  assert.equal(call('POST', '/review/' + direct.id, { decision:'Approved' }, coordinator).data.status, 'Approved');
  const seedReview = call('GET', '/review', null, coordinator).data.find(row => row.id === 'DEMO-REGISTRAR');
  assert.equal(seedReview.status, 'Submitted');
  restart();
  const record = call('GET', '/submissions', null, focal).data.find(row => row.id === created.id);
  assert.equal(record.status, 'Approved');
  assert.equal(record.value, 14);
  assert.deepEqual(record.history.map(event => event.decision), ['Submitted','Returned','Resubmitted','Approved']);
  assert.deepEqual(record.history.map(event => event.snapshot.value), [0,0,14,14]);
  assert.equal(record.history[1].actor, 'Samir Demo');
  assert.equal(record.history[1].note, 'Confirm revised source');
  assert.ok(record.history.every(event => Number.isFinite(Date.parse(event.timestamp))));
  assert.deepEqual(call('GET', '/rankings/2026', null, focal).data, before);
  assert.equal(call('GET', '/review', null, coordinator).data.filter(row => row.id === 'DEMO-REGISTRAR').length, 1);
}));


test('V07 — offices submit only indicators they own and coverage reports each owner', () => fixture(({ call, login }) => {
  const registrar = login('registrar');
  const hr = login('hr');
  const coordinator = login('coordinator');
  const viewer = login('manager');
  status(403, () => call('POST', '/submissions', { ...data, indicator:'SUS' }, registrar));
  status(403, () => call('POST', '/submissions', { ...data, indicator:'AR' }, hr));
  const own = call('POST', '/submissions', { ...data, indicator:'IFR', evidence:'Fictional HR count' }, hr).data;
  assert.equal(own.office, 'HR');
  const catalog = call('GET', '/bootstrap', null, viewer).data;
  assert.deepEqual(catalog.indicators.find(item => item.id === 'FSR').owners, ['HR','Registrar']);
  assert.equal(catalog.indicators.find(item => item.id === 'SUS').lens, 'Sustainability');
  call('POST', '/review/' + own.id, { decision:'Approved' }, coordinator);
  const report = call('GET', '/coverage/2026', null, viewer).data;
  const status2026 = (id, office) => report.rows.find(row => row.id === id).owners.find(owner => owner.office === office).status;
  assert.equal(status2026('IFR', 'HR'), 'Approved');
  assert.equal(status2026('FSR', 'Registrar'), 'Submitted');
  assert.equal(status2026('SUS', 'Sustainability and Estates'), 'Not submitted');
  const owners = report.rows.reduce((sum, row) => sum + row.owners.length, 0);
  assert.equal(Object.values(report.summary).reduce((a, b) => a + b, 0), owners);
  assert.equal(call('GET', '/coverage/2023', null, viewer).data.summary.Approved, 0);
  status(404, () => call('GET', '/coverage/1999', null, viewer));
}));

test('V08 — only the coordinator maintains published results, with validation and a change log', () => fixture(({ call, login, restart }) => {
  const coordinator = login('coordinator');
  const viewer = login('manager');
  const focal = login('registrar');
  const weights = { AR:30, CPF:20, ER:15, EO:5, FSR:10, IFR:5, IRN:5, ISR:5, ISD:0, SUS:5 };
  const edition = { rank:'751–760', overall:44.5, source:'Fictional Group 5 demo dataset · edition 2027', scores:{ AR:45, CPF:0, SUS:null }, weights };
  status(403, () => call('POST', '/rankings/2027', edition, viewer));
  status(403, () => call('POST', '/rankings/2027', edition, focal));
  for (const invalid of [{ rank:'' }, { overall:101 }, { overall:-1 }, { source:' ' }, { scores:{ AR:150 } }, { scores:{ XX:1 } }, { scores:{ AR:'high' } }, { weights:undefined }, { weights:{ ...weights, AR:20 } }, { weights:{ ...weights, AR:null, ER:45 }, scores:{ AR:10 } }]) {
    status(400, () => call('POST', '/rankings/2027', { ...edition, ...invalid }, coordinator));
  }
  status(400, () => call('POST', '/rankings/1999', edition, coordinator));
  const created = call('POST', '/rankings/2027', edition, coordinator).data;
  assert.equal(created.rank, '751–760');
  assert.equal(created.lastChange.action, 'Created');
  assert.equal(created.lastChange.actor, 'Samir Demo');
  assert.equal(created.scores.find(score => score.indicator === 'CPF').score, 0);
  assert.equal(created.scores.find(score => score.indicator === 'SUS').score, null);
  assert.equal(created.scores.find(score => score.indicator === 'ER').score, null);
  assert.equal(call('GET', '/bootstrap', null, viewer).data.editions[0], 2027);
  assert.deepEqual(call('GET', '/trends/CPF', null, viewer).data.map(point => point.score), [0,null,29,34,0]);
  const updated = call('POST', '/rankings/2027', { ...edition, rank:'741–750' }, coordinator).data;
  assert.equal(updated.lastChange.action, 'Updated');
  restart();
  assert.equal(call('GET', '/rankings/2027', null, viewer).data.rank, '741–750');
}));

test('V09 — weights belong to each edition, role home pages and sign-out', () => fixture(({ call, login }) => {
  const viewer = login('manager');
  const old = call('GET', '/rankings/2023', null, viewer).data.weights;
  const current = call('GET', '/rankings/2026', null, viewer).data.weights;
  assert.equal(old.AR, 40);
  assert.equal(old.SUS, null);
  assert.equal(current.AR, 30);
  assert.equal(current.ISD, 0);
  for (const year of [2023, 2024, 2025, 2026]) {
    const w = call('GET', '/rankings/' + year, null, viewer).data.weights;
    assert.equal(Object.values(w).reduce((sum, value) => sum + (value ?? 0), 0), 100);
  }
  assert.equal(call('GET', '/coverage/2023', null, viewer).data.rows.find(row => row.id === 'AR').weight, 40);
  const management = call('GET', '/dashboard', null, viewer).data;
  assert.equal(management.latest.year, 2026);
  assert.equal(management.previous.year, 2025);
  const coordinator = call('GET', '/dashboard', null, login('coordinator')).data;
  assert.equal(coordinator.awaiting, 1);
  assert.equal(coordinator.offices.find(row => row.office === 'Registrar').awaiting, 1);
  assert.equal(coordinator.offices.find(row => row.office === 'HR').owned, 3);
  const registrar = login('registrar');
  const office = call('GET', '/dashboard', null, registrar).data;
  assert.deepEqual(office.indicators.map(row => row.id), ['FSR', 'ISR', 'ISD']);
  assert.equal(office.indicators.find(row => row.id === 'FSR').status, 'Submitted');
  call('POST', '/review/DEMO-REGISTRAR', { decision:'Returned', note:'Add the census date' }, login('coordinator'));
  assert.equal(call('GET', '/dashboard', null, registrar).data.returned[0].note, 'Add the census date');
  status(401, () => call('GET', '/dashboard'));
  const result = call('POST', '/logout', null, registrar);
  assert.equal(result.clearToken, true);
  status(401, () => call('GET', '/dashboard', null, registrar));
}));