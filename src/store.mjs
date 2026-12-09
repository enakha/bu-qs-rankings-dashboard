
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, createHash, timingSafeEqual } from 'node:crypto';
import { accounts, DEMO_PASSWORD, editionWeights, indicators, indicatorInfo, results } from '../data/seed.mjs';

export class RequestError extends Error {
  constructor(status, message) { super(message); this.status = status; }
}

const roles = (account, role) => {
  if (!account || account.role !== role) throw new RequestError(403, 'This action requires the ' + role + ' demo role.');
};
const tokenHash = token => createHash('sha256').update(token).digest('hex');
const validText = (value, max) => typeof value === 'string' && value.trim() && value.trim().length <= max;

export function openStore(file) {
  const db = new DatabaseSync(file);
  db.exec(`
    PRAGMA foreign_keys = ON;
    PRAGMA journal_mode = WAL;
    PRAGMA busy_timeout = 3000;
    CREATE TABLE IF NOT EXISTS editions (
      year INTEGER PRIMARY KEY, rank TEXT NOT NULL, overall REAL, source TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS indicators (
      id TEXT PRIMARY KEY, name TEXT NOT NULL, weight INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS scores (
      edition INTEGER REFERENCES editions(year), indicator TEXT REFERENCES indicators(id),
      score REAL, PRIMARY KEY (edition, indicator)
    );
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, account TEXT NOT NULL, expires INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS submissions (
      id TEXT PRIMARY KEY, office TEXT NOT NULL, edition INTEGER REFERENCES editions(year),
      indicator TEXT REFERENCES indicators(id), value REAL NOT NULL CHECK(value >= 0),
      unit TEXT NOT NULL, evidence TEXT NOT NULL,
      status TEXT NOT NULL CHECK(status IN ('Submitted','Returned','Resubmitted','Approved')),
      updated TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS history (
      event_id INTEGER PRIMARY KEY, submission TEXT REFERENCES submissions(id), actor TEXT NOT NULL,
      decision TEXT NOT NULL, note TEXT NOT NULL, timestamp TEXT NOT NULL,
      snapshot TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS edition_weights (
      edition INTEGER REFERENCES editions(year), indicator TEXT REFERENCES indicators(id),
      weight REAL CHECK(weight IS NULL OR (weight >= 0 AND weight <= 100)), PRIMARY KEY (edition, indicator)
    );
    CREATE TABLE IF NOT EXISTS edition_changes (
      event_id INTEGER PRIMARY KEY, year INTEGER REFERENCES editions(year), actor TEXT NOT NULL,
      action TEXT NOT NULL, timestamp TEXT NOT NULL
    );
  `);

  function atomic(task) {
    db.exec('BEGIN IMMEDIATE');
    try {
      const result = task();
      db.exec('COMMIT');
      return result;
    } catch (error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }

  atomic(() => {
    for (const indicator of indicators) db.prepare('INSERT OR IGNORE INTO indicators VALUES (?, ?, ?)').run(...indicator);
    for (const [year, rank, overall, scores] of results) {
      db.prepare('INSERT OR IGNORE INTO editions VALUES (?, ?, ?, ?)').run(year, rank, overall, 'Fictional Group 5 demo dataset · edition ' + year);
      scores.forEach((score, i) => db.prepare('INSERT OR IGNORE INTO scores VALUES (?, ?, ?)').run(year, indicators[i][0], score));
      for (const [id] of indicators) {
        db.prepare('INSERT OR IGNORE INTO edition_weights VALUES (?, ?, ?)').run(year, id, editionWeights[year]?.[id] ?? null);
      }
    }
    const demoId = 'DEMO-REGISTRAR';
    const timestamp = '2026-12-06T09:00:00.000Z';
    const seed = db.prepare('INSERT OR IGNORE INTO submissions VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)')
      .run(demoId, 'Registrar', 2026, 'FSR', 320, 'faculty members', 'Fictional Registrar summary DEMO-26', 'Submitted', timestamp);
    if (seed.changes) addEvent(demoId, accounts.find(account => account.id === 'registrar'), 'Submitted', '', timestamp);
  });

  const get = id => db.prepare('SELECT * FROM submissions WHERE id = ?').get(id);

  function detail(row) {
    return { ...row, history: db.prepare('SELECT actor, decision, note, timestamp, snapshot FROM history WHERE submission = ? ORDER BY event_id')
      .all(row.id).map(event => ({ ...event, snapshot: JSON.parse(event.snapshot) })) };
  }

  function addEvent(id, account, decision, note, timestamp) {
    const snapshot = db.prepare('SELECT edition, indicator, value, unit, evidence FROM submissions WHERE id = ?').get(id);
    db.prepare('INSERT INTO history (submission, actor, decision, note, timestamp, snapshot) VALUES (?, ?, ?, ?, ?, ?)')
      .run(id, account.name, decision, note, timestamp, JSON.stringify(snapshot));
  }

  function edition(year) {
    const row = db.prepare('SELECT * FROM editions WHERE year = ?').get(year);
    if (!row) throw new RequestError(404, 'Ranking edition was not found.');
    const change = db.prepare('SELECT actor, action, timestamp FROM edition_changes WHERE year = ? ORDER BY event_id DESC LIMIT 1').get(year);
    return { ...row, sample: true, lastChange: change ?? null, weights: weights(year),
      scores: db.prepare('SELECT indicator, score FROM scores WHERE edition = ? ORDER BY indicator').all(year) };
  }

  // Weights of one edition's methodology; null means the indicator was not used that year.
  function weights(year) {
    const rows = db.prepare('SELECT indicator, weight FROM edition_weights WHERE edition = ?').all(year);
    return Object.fromEntries(indicators.map(([id]) => [id, rows.find(row => row.indicator === id)?.weight ?? null]));
  }

  const score = value => value === null || (typeof value === 'number' && Number.isFinite(value) && value >= 0 && value <= 100);

  function saveEdition(account, year, body) {
    roles(account, 'coordinator');
    if (!Number.isInteger(year) || year < 2000 || year > 2100) throw new RequestError(400, 'Enter an edition year from 2000 to 2100.');
    if (!body || !validText(body.rank, 20)) throw new RequestError(400, 'Enter the rank or rank band as published (1–20 characters).');
    if (body.overall === undefined || !score(body.overall)) throw new RequestError(400, 'Overall score must be blank or a number from 0 to 100.');
    if (!validText(body.source, 180)) throw new RequestError(400, 'Enter the publication source (1–180 characters).');
    const scores = body.scores ?? {};
    if (typeof scores !== 'object' || Array.isArray(scores)) throw new RequestError(400, 'Scores must list indicator values.');
    for (const [id, value] of Object.entries(scores)) {
      if (!indicatorInfo[id]) throw new RequestError(400, 'Unknown indicator ' + id + '.');
      if (!score(value)) throw new RequestError(400, 'Each indicator score must be blank or a number from 0 to 100.');
    }
    const weighting = body.weights;
    if (!weighting || typeof weighting !== 'object' || Array.isArray(weighting)) throw new RequestError(400, 'Enter the methodology weights for this edition.');
    for (const [id, value] of Object.entries(weighting)) {
      if (!indicatorInfo[id]) throw new RequestError(400, 'Unknown indicator ' + id + '.');
      if (!score(value)) throw new RequestError(400, 'Each weight must be blank or a number from 0 to 100.');
    }
    const total = Object.values(weighting).reduce((sum, value) => sum + (value ?? 0), 0);
    if (Math.abs(total - 100) > 0.01) throw new RequestError(400, 'Methodology weights must add up to 100% (currently ' + total + '%).');
    for (const [id] of indicators) {
      if (weighting[id] == null && scores[id] != null) throw new RequestError(400, 'An indicator outside this edition’s methodology cannot have a score.');
    }
    return atomic(() => {
      const exists = db.prepare('SELECT 1 FROM editions WHERE year = ?').get(year);
      db.prepare('INSERT INTO editions VALUES (?, ?, ?, ?) ON CONFLICT(year) DO UPDATE SET rank = excluded.rank, overall = excluded.overall, source = excluded.source')
        .run(year, body.rank.trim(), body.overall, body.source.trim());
      for (const [id] of indicators) {
        db.prepare('INSERT INTO scores VALUES (?, ?, ?) ON CONFLICT(edition, indicator) DO UPDATE SET score = excluded.score')
          .run(year, id, scores[id] ?? null);
        db.prepare('INSERT INTO edition_weights VALUES (?, ?, ?) ON CONFLICT(edition, indicator) DO UPDATE SET weight = excluded.weight')
          .run(year, id, weighting[id] ?? null);
      }
      db.prepare('INSERT INTO edition_changes (year, actor, action, timestamp) VALUES (?, ?, ?, ?)')
        .run(year, account.name, exists ? 'Updated' : 'Created', new Date().toISOString());
      return edition(year);
    });
  }

  function coverage(year) {
    const weighting = edition(year).weights;
    const latest = db.prepare('SELECT status, updated FROM submissions WHERE edition = ? AND indicator = ? AND office = ? ORDER BY updated DESC, id LIMIT 1');
    const rows = indicators.map(([id, name]) => ({
      id, name, weight: weighting[id], ...indicatorInfo[id],
      owners: indicatorInfo[id].owners.map(office => {
        const row = latest.get(year, id, office);
        return { office, status: row?.status ?? 'Not submitted', updated: row?.updated ?? null };
      })
    }));
    const summary = { Approved: 0, Submitted: 0, Resubmitted: 0, Returned: 0, 'Not submitted': 0 };
    for (const row of rows) for (const owner of row.owners) summary[owner.status] += 1;
    return { year, rows, summary };
  }

  function trend(id) {
    if (!db.prepare('SELECT 1 FROM indicators WHERE id = ?').get(id)) throw new RequestError(404, 'Indicator was not found.');
    return db.prepare('SELECT year, score FROM editions LEFT JOIN scores ON edition = year AND indicator = ? ORDER BY year').all(id);
  }

  function validate(body) {
    if (!body || !Number.isInteger(body.edition) || !db.prepare('SELECT 1 FROM editions WHERE year = ?').get(body.edition)) {
      throw new RequestError(400, 'Choose a valid reporting edition.');
    }
    if (!validText(body.indicator, 5) || !db.prepare('SELECT 1 FROM indicators WHERE id = ?').get(body.indicator)) {
      throw new RequestError(400, 'Choose a valid indicator.');
    }
    if (typeof body.value !== 'number' || !Number.isFinite(body.value) || body.value < 0) {
      throw new RequestError(400, 'Enter a finite numeric value of zero or greater.');
    }
    if (!validText(body.unit, 60)) throw new RequestError(400, 'Enter a unit of 1–60 characters.');
    if (!validText(body.evidence, 180)) throw new RequestError(400, 'Enter a fictional evidence reference of 1–180 characters.');
  }

  function list(account, queue = false) {
    if (queue) {
      roles(account, 'coordinator');
      return db.prepare("SELECT * FROM submissions WHERE status IN ('Submitted','Resubmitted') ORDER BY updated, id").all().map(detail);
    }
    roles(account, 'department');
    return db.prepare('SELECT * FROM submissions WHERE office = ? ORDER BY updated DESC, id').all(account.office).map(detail);
  }

  function submit(account, body, id) {
    roles(account, 'department');
    validate(body);
    const ownsIndicator = () => {
      if (!indicatorInfo[body.indicator].owners.includes(account.office)) {
        throw new RequestError(403, 'The ' + account.office + ' office is not a listed data owner for this indicator.');
      }
    };

    return atomic(() => {
      const now = new Date().toISOString();
      const fields = [body.edition, body.indicator, body.value, body.unit.trim(), body.evidence.trim()];
      if (id) {
        const row = get(id);
        if (!row || row.office !== account.office) throw new RequestError(404, 'Submission was not found for your office.');
        if (row.status !== 'Returned') throw new RequestError(409, 'Only returned submissions can be resubmitted.');
        ownsIndicator();
        db.prepare("UPDATE submissions SET edition=?, indicator=?, value=?, unit=?, evidence=?, status='Resubmitted', updated=? WHERE id=?")
          .run(...fields, now, id);
        addEvent(id, account, 'Resubmitted', '', now);
      } else {
        ownsIndicator();
        id = randomUUID();
        db.prepare("INSERT INTO submissions VALUES (?, ?, ?, ?, ?, ?, ?, 'Submitted', ?)")
          .run(id, account.office, ...fields, now);
        addEvent(id, account, 'Submitted', '', now);
      }
      return detail(get(id));
    });
  }

  function review(account, id, body) {
    roles(account, 'coordinator');
    const { decision, note } = body ?? {};
    if (!['Approved', 'Returned'].includes(decision)) throw new RequestError(400, 'Choose Approve or Return.');
    if (decision === 'Returned' && !validText(note, 180)) throw new RequestError(400, 'Enter a correction note of 1–180 characters.');
    return atomic(() => {
      const row = get(id);
      if (!row) throw new RequestError(404, 'Submission was not found.');
      if (!['Submitted', 'Resubmitted'].includes(row.status)) throw new RequestError(409, 'This submission is no longer awaiting review.');
      const now = new Date().toISOString();
      db.prepare('UPDATE submissions SET status=?, updated=? WHERE id=?').run(decision, now, id);
      addEvent(id, account, decision, decision === 'Returned' ? note.trim() : '', now);
      return detail(get(id));
    });
  }

  function dashboard(account) {
    if (!account) throw new RequestError(401, 'Sign in first.');
    const years = db.prepare('SELECT year FROM editions ORDER BY year DESC').all().map(row => row.year);
    const latest = years[0];
    const report = coverage(latest);
    const count = sql => db.prepare(sql).get().n;
    if (account.role === 'management') {
      return { role: account.role, latest: edition(latest), previous: years[1] ? edition(years[1]) : null, summary: report.summary };
    }
    if (account.role === 'coordinator') {
      const offices = [...new Set(Object.values(indicatorInfo).flatMap(info => info.owners))].map(office => {
        const owned = report.rows.flatMap(row => row.owners.filter(owner => owner.office === office));
        const tally = status => owned.filter(owner => owner.status === status).length;
        return { office, owned: owned.length, approved: tally('Approved'), awaiting: tally('Submitted') + tally('Resubmitted'),
          returned: tally('Returned'), missing: tally('Not submitted') };
      });
      return { role: account.role, edition: latest, summary: report.summary, offices,
        awaiting: count("SELECT COUNT(*) AS n FROM submissions WHERE status IN ('Submitted','Resubmitted')"),
        returned: count("SELECT COUNT(*) AS n FROM submissions WHERE status = 'Returned'") };
    }
    const mine = report.rows
      .map(row => ({ id: row.id, name: row.name, weight: row.weight, lens: row.lens,
        status: row.owners.find(owner => owner.office === account.office)?.status }))
      .filter(row => row.status);
    const returned = list(account).filter(row => row.status === 'Returned').map(row => ({
      id: row.id, indicator: row.indicator, edition: row.edition,
      note: [...row.history].reverse().find(event => event.decision === 'Returned')?.note ?? '' }));
    return { role: account.role, office: account.office, edition: latest, indicators: mine, returned };
  }

  function signOut(token) {
    if (token) db.prepare('DELETE FROM sessions WHERE token = ?').run(tokenHash(token));
  }

  function session(token) {
    if (!token) return null;
    const row = db.prepare('SELECT account FROM sessions WHERE token = ? AND expires > ?').get(tokenHash(token), Date.now());
    return accounts.find(account => account.id === row?.account) ?? null;
  }

  // UC07: sign in with a demo email and password. A wrong email and a wrong password give
  // the same 401 so the response does not reveal which accounts exist.
  function signIn(credentials, previous) {
    const email = typeof credentials?.email === 'string' ? credentials.email.trim().toLowerCase() : '';
    const password = typeof credentials?.password === 'string' ? credentials.password : '';
    if (!email || !password) throw new RequestError(400, 'Enter your email and password.');
    const account = accounts.find(candidate => candidate.email === email);
    const digest = value => createHash('sha256').update(value).digest();
    if (!account || !timingSafeEqual(digest(password), digest(DEMO_PASSWORD))) {
      throw new RequestError(401, 'Email or password is incorrect.');
    }
    const token = randomUUID();
    atomic(() => {
      db.prepare('DELETE FROM sessions WHERE expires <= ? OR token = ?').run(Date.now(), previous ? tokenHash(previous) : '');
      db.prepare('INSERT INTO sessions VALUES (?, ?, ?)').run(tokenHash(token), account.id, Date.now() + 8 * 60 * 60 * 1000);
    });
    return { token, account };
  }

  return { edition, trend, list, submit, review, session, signIn, saveEdition, coverage, dashboard, signOut, close: () => db.close(),
    catalog: () => ({
      accounts, editions: db.prepare('SELECT year FROM editions ORDER BY year DESC').all().map(row => row.year),
      indicators: db.prepare('SELECT * FROM indicators ORDER BY rowid').all().map(row => ({ ...row, ...indicatorInfo[row.id] }))
    }) };
}

