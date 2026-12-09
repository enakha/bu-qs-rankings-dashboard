import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import { chartSegments } from "./chart.mjs";
import { api, DISCLAIMER } from "./client.jsx";
import "./styles.css";

// Views that need a particular role. The API enforces the same rule server-side.
const modules = [
  { id: "rankings", label: "Rankings" },
  { id: "owners", label: "Data Owners" },
  { id: "submissions", label: "My Submissions", role: "department" },
  { id: "review", label: "Review Queue", role: "coordinator" },
  { id: "publish", label: "Published Results", role: "coordinator" },
];

const Icons = {
  management: (
    <svg viewBox="0 0 96 96">
      <circle cx="56" cy="20" r="11" fill="#2f8cf0" />
      <path d="M36 64V48a12 12 0 0 1 12-12h16a12 12 0 0 1 12 12v16z" fill="#2f8cf0" />
      <path d="M50 36h12l-6 22z" fill="#e9f2ff" />
      <path d="M56 40l-3 6 3 12 3-12z" fill="#1d4f9e" />
      <circle cx="32" cy="68" r="17" fill="#7b4fe0" />
      <circle cx="32" cy="68" r="9" fill="#efe8ff" />
      <path
        d="M27 68l4 4 7-8"
        fill="none"
        stroke="#7b4fe0"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      {[0, 60, 120, 180, 240, 300].map((angle) => (
        <rect
          key={angle}
          x="29"
          y="47"
          width="6"
          height="7"
          rx="1.5"
          fill="#7b4fe0"
          transform={`rotate(${angle} 32 68)`}
        />
      ))}
    </svg>
  ),
  coordinator: (
    <svg viewBox="0 0 96 96">
      <rect
        x="44"
        y="14"
        width="40"
        height="52"
        rx="4"
        fill="#e9eef4"
        stroke="#556b82"
        strokeWidth="3"
      />
      <rect x="56" y="9" width="16" height="9" rx="3" fill="#556b82" />
      <path
        d="M52 32l4 4 7-8M52 48l4 4 7-8"
        fill="none"
        stroke="#2e9b5f"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M67 32h10M67 48h10"
        stroke="#8796a8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="26" cy="38" r="11" fill="#f2c7a5" />
      <path d="M15 36a11 11 0 0 1 22 0c-4-5-14-5-22 0z" fill="#3b2a20" />
      <path d="M8 86V68a14 14 0 0 1 14-14h8a14 14 0 0 1 14 14v18z" fill="#2c3e57" />
      <path d="M22 54h8l-4 14z" fill="#fff" />
      <path d="M26 56l-2 4 2 8 2-8z" fill="#c83c3c" />
    </svg>
  ),
  registrar: (
    <svg viewBox="0 0 96 96">
      <rect
        x="54"
        y="36"
        width="34"
        height="44"
        rx="3"
        fill="#fff"
        stroke="#6b7f99"
        strokeWidth="3"
      />
      <path
        d="M61 47h20M61 55h20M61 63h14"
        stroke="#8ea2b8"
        strokeWidth="3"
        strokeLinecap="round"
      />
      <circle cx="78" cy="71" r="5" fill="#e34d4d" />
      <path d="M14 22l22-9 22 9-22 9z" fill="#1f2b3a" />
      <path d="M24 26v8c0 4 24 4 24 0v-8l-12 5z" fill="#2c3b4f" />
      <path d="M54 22v12" stroke="#f0b429" strokeWidth="3" />
      <circle cx="36" cy="44" r="12" fill="#f4c9a6" />
      <path d="M12 86V74a16 16 0 0 1 16-16h16a16 16 0 0 1 16 16v12z" fill="#3f7fc9" />
      <path d="M30 58h12l-6 18z" fill="#fff" />
      <path d="M36 61l-3 5 3 10 3-10z" fill="#4d9b45" />
    </svg>
  ),
};

const roleCards = [
  {
    key: "management",
    account: "manager",
    title: "Management",
    text: "Read-only view of ranks, scores, trends and data coverage.",
    tone: "green",
  },
  {
    key: "coordinator",
    account: "coordinator",
    title: "QS Coordinator",
    text: "Review departmental evidence and maintain published results.",
    tone: "slate",
  },
  {
    key: "registrar",
    title: "Office Focal Person",
    text: "Submit and correct the indicator data your office owns.",
    tone: "teal",
    offices: true,
  },
];

// One role card per role (UC07). The demo email is filled in; the user types the
// password and the server checks both. Shows no ranking data before sign-in (S07).
function RoleCard({ card, accounts, offices, onSignIn, busy, ready, error }) {
  const [office, setOffice] = useState("registrar");
  const id = card.offices ? office : card.account;
  const defaultEmail = accounts.find((item) => item.id === id)?.email ?? "";
  const [email, setEmail] = useState(null);
  const [password, setPassword] = useState("");
  const shownEmail = email ?? defaultEmail;
  const prefix = "signin-" + card.key;
  function submit(event) {
    event.preventDefault();
    onSignIn(shownEmail, password, card.key);
  }
  return (
    <form
      className={"portal-card role-card tone-" + card.tone}
      onSubmit={submit}
      noValidate
    >
      <span className="card-icon" aria-hidden="true">
        {Icons[card.key]}
      </span>
      <div className="card-body">
        <h2>{card.title}</h2>
        <p>{card.text}</p>
        {card.offices && (
          <label>
            Office
            <select
              aria-label="Your office"
              value={office}
              onChange={(event) => {
                setOffice(event.target.value);
                setEmail(null);
              }}
            >
              {offices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.office}
                </option>
              ))}
            </select>
          </label>
        )}
        <label htmlFor={prefix + "-email"}>Email</label>
        <input
          id={prefix + "-email"}
          type="email"
          autoComplete="username"
          aria-label={card.title + " email"}
          value={shownEmail}
          onChange={(event) => setEmail(event.target.value)}
        />
        <label htmlFor={prefix + "-password"}>Password</label>
        <input
          id={prefix + "-password"}
          type="password"
          autoComplete="current-password"
          aria-label={card.title + " password"}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        <button
          type="submit"
          disabled={!ready || busy}
          aria-label={"Sign in as " + card.title}
        >
          Sign In <span aria-hidden="true">⟶</span>
        </button>
      </div>
    </form>
  );
}

function SignIn({ catalog, onSignIn, busy, error, errorCard }) {
  const accounts = catalog?.accounts ?? [];
  const offices = accounts.filter((item) => item.role === "department");
  return (
    <main id="main" className="landing signin">
      <div className="wrap">
        <div className="signin-head">
          <p className="eyebrow">Quality Directorate Portal · QS module</p>
          <h1 tabIndex={-1}>Sign in to the QS Rankings Dashboard</h1>
          <p className="lead">
            Choose your role, enter the password and press Sign In. This prototype uses
            fictional demo accounts; the demo password for every account is{" "}
            <code className="demo-pass">Demo@2026</code>.
          </p>
        </div>
        <div className="cards roles">
          {roleCards.map((card) => (
            <RoleCard
              key={card.key}
              card={card}
              accounts={accounts}
              offices={offices}
              onSignIn={onSignIn}
              busy={busy}
              ready={Boolean(catalog)}
              error={errorCard === card.key ? error : ""}
            />
          ))}
        </div>
      </div>
    </main>
  );
}
const weightText = (weight) =>
  weight === null || weight === undefined ? "Not used" : weight + "%";
const totalOf = (summary) =>
  Object.values(summary).reduce((sum, value) => sum + value, 0);

function Kpi({ label, value, note, tone = "", children }) {
  return (
    <article className={"panel kpi " + tone}>
      <h2>{label}</h2>
      <strong>{value}</strong>
      {note && <small>{note}</small>}
      {children}
    </article>
  );
}

function Change({ from, to }) {
  if (from === null || from === undefined || to === null || to === undefined)
    return <span className="unavailable">—</span>;
  const diff = Math.round((to - from) * 10) / 10;
  const kind = diff > 0 ? "up" : diff < 0 ? "down" : "same";
  return (
    <span className={"change " + kind}>
      {diff > 0 ? "▲ +" + diff : diff < 0 ? "▼ " + diff : "No change"}
    </span>
  );
}

function Home({ account, catalog, navigate }) {
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let live = true;
    api("/dashboard")
      .then((result) => {
        if (live) setData(result);
      })
      .catch((failure) => {
        if (live) setError(failure.message);
      });
    return () => {
      live = false;
    };
  }, []);
  const intro = {
    management:
      "Follow BU’s published QS results and how complete this year’s evidence is.",
    coordinator:
      "Records waiting for your decision and each office’s progress this edition.",
    department:
      "The indicators your office supplies and anything that needs your attention.",
  }[account.role];
  const name = (id) => catalog.indicators.find((item) => item.id === id)?.name ?? id;
  return (
    <section className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">{account.label}</p>
          <h1 tabIndex={-1}>Welcome, {account.name.split(" ")[0]}</h1>
          <p>{intro}</p>
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Loading your overview…</p>}

      {data?.role === "management" && (
        <>
          <div className="summary four">
            <Kpi
              label={"QS rank " + data.latest.year}
              value={data.latest.rank}
              note={data.previous && data.previous.year + ": " + data.previous.rank}
            />
            <Kpi
              label="Overall score"
              value={data.latest.overall ?? "Unavailable"}
              tone="kpi-score"
            >
              {data.previous && (
                <Change from={data.previous.overall} to={data.latest.overall} />
              )}
            </Kpi>
            <Kpi
              label="Evidence approved"
              value={data.summary.Approved + " / " + totalOf(data.summary)}
              note={"Owner records for " + data.latest.year}
              tone="kpi-source"
            />
            <Kpi
              label="Awaiting review"
              value={data.summary.Submitted + data.summary.Resubmitted}
              note="Departmental records"
              tone="kpi-alert"
            />
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2>
                Indicator changes{" "}
                {data.previous ? data.previous.year + " → " + data.latest.year : ""}
              </h2>
              <button
                type="button"
                className="secondary"
                onClick={() => navigate("rankings")}
              >
                Open full rankings
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Indicator</th>
                    <th scope="col">Weight {data.latest.year}</th>
                    <th scope="col">{data.previous?.year ?? "Previous"}</th>
                    <th scope="col">{data.latest.year}</th>
                    <th scope="col">Change</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.indicators.map((item) => {
                    const now = data.latest.scores.find(
                      (row) => row.indicator === item.id,
                    )?.score;
                    const before = data.previous?.scores.find(
                      (row) => row.indicator === item.id,
                    )?.score;
                    return (
                      <tr key={item.id}>
                        <td>{item.name}</td>
                        <td>{weightText(data.latest.weights[item.id])}</td>
                        <td>
                          {before ?? <span className="unavailable">Unavailable</span>}
                        </td>
                        <td>{now ?? <span className="unavailable">Unavailable</span>}</td>
                        <td>
                          <Change from={before} to={now} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {data?.role === "coordinator" && (
        <>
          <div className="summary four">
            <Kpi
              label="Awaiting your review"
              value={data.awaiting}
              note="All editions"
              tone="kpi-alert"
            >
              <button type="button" onClick={() => navigate("review")}>
                Open review queue
              </button>
            </Kpi>
            <Kpi
              label="Returned to offices"
              value={data.returned}
              note="Waiting for correction"
            />
            <Kpi
              label={"Approved " + data.edition}
              value={data.summary.Approved + " / " + totalOf(data.summary)}
              note="Owner records"
              tone="kpi-score"
            />
            <Kpi
              label="Not submitted"
              value={data.summary["Not submitted"]}
              note={"Edition " + data.edition}
              tone="kpi-source"
            />
          </div>
          <div className="panel">
            <div className="panel-head">
              <h2>Office progress · edition {data.edition}</h2>
              <button
                type="button"
                className="secondary"
                onClick={() => navigate("publish")}
              >
                Maintain published results
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Office</th>
                    <th scope="col">Progress</th>
                    <th scope="col">Approved</th>
                    <th scope="col">Awaiting</th>
                    <th scope="col">Returned</th>
                    <th scope="col">Not submitted</th>
                  </tr>
                </thead>
                <tbody>
                  {data.offices.map((row) => (
                    <tr key={row.office}>
                      <td>{row.office}</td>
                      <td>
                        <span className="meter wide" aria-hidden="true">
                          <span
                            style={{ width: (row.approved / row.owned) * 100 + "%" }}
                          />
                        </span>
                      </td>
                      <td>
                        {row.approved} / {row.owned}
                      </td>
                      <td>{row.awaiting}</td>
                      <td>{row.returned}</td>
                      <td>{row.missing}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {data?.role === "department" && (
        <>
          <div className="summary four">
            <Kpi
              label="Indicators you own"
              value={data.indicators.length}
              note={data.office + " office"}
            />
            <Kpi
              label="Approved"
              value={data.indicators.filter((row) => row.status === "Approved").length}
              note={"Edition " + data.edition}
              tone="kpi-score"
            />
            <Kpi
              label="Awaiting review"
              value={
                data.indicators.filter((row) =>
                  ["Submitted", "Resubmitted"].includes(row.status),
                ).length
              }
              note="With the QS Coordinator"
              tone="kpi-source"
            />
            <Kpi
              label="Needs correction"
              value={data.returned.length}
              note="Returned to you"
              tone="kpi-alert"
            />
          </div>
          {data.returned.length > 0 && (
            <div className="panel attention">
              <h2>Returned for correction</h2>
              <ul className="todo">
                {data.returned.map((row) => (
                  <li key={row.id}>
                    <div>
                      <strong>
                        {name(row.indicator)} · {row.edition}
                      </strong>
                      <p>Coordinator note: {row.note}</p>
                    </div>
                    <button type="button" onClick={() => navigate("submissions")}>
                      Correct now
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          <div className="panel">
            <div className="panel-head">
              <h2>Your indicators · edition {data.edition}</h2>
              <button type="button" onClick={() => navigate("submissions")}>
                Submit data
              </button>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Indicator</th>
                    <th scope="col" className="col-lens">
                      QS lens
                    </th>
                    <th scope="col">Weight</th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.indicators.map((row) => (
                    <tr key={row.id}>
                      <td>{row.name}</td>
                      <td className="col-lens">{row.lens}</td>
                      <td>{weightText(row.weight)}</td>
                      <td>
                        <span className={statusClass(row.status)}>{row.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </section>
  );
}
function Trend({ points, label }) {
  const step = 640 / Math.max(points.length - 1, 1);
  const x = (year) => 55 + step * points.findIndex((point) => point.year === year);
  const y = (score) => 204 - score * 1.65;
  return (
    <figure className="trend">
      <svg viewBox="0 0 750 246" role="img" aria-label={label + " score history"}>
        {[0, 25, 50, 75, 100].map((tick) => (
          <g key={tick}>
            <line x1="55" x2="695" y1={y(tick)} y2={y(tick)} className="gridline" />
            <text x="14" y={y(tick) + 5}>
              {tick}
            </text>
          </g>
        ))}
        {chartSegments(points)
          .filter((segment) => segment.length > 1)
          .map((segment) => (
            <polyline
              key={segment[0].year}
              points={segment
                .map((point) => x(point.year) + "," + y(point.score))
                .join(" ")}
              className="trend-line"
            />
          ))}
        {points.map((point) => (
          <g key={point.year}>
            {point.score !== null && (
              <circle
                cx={x(point.year)}
                cy={y(point.score)}
                r="5"
                className="trend-point"
              />
            )}
            <text x={x(point.year)} y="232" textAnchor="middle">
              {point.year}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        {points
          .map((point) => point.year + ": " + (point.score ?? "Unavailable"))
          .join(" · ")}
      </figcaption>
    </figure>
  );
}

function ScoreCell({ value }) {
  if (value === null) return <span className="unavailable">Unavailable</span>;
  return (
    <span className="score">
      <span className="meter" aria-hidden="true">
        <span style={{ width: value + "%" }} />
      </span>
      {value}
    </span>
  );
}

function Rankings({ catalog }) {
  const [year, setYear] = useState(catalog.editions[0]);
  const [indicator, setIndicator] = useState("CPF");
  const [result, setResult] = useState(null);
  const [points, setPoints] = useState([]);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    setResult(null);
    setError("");
    api("/rankings/" + year)
      .then((data) => {
        if (current) setResult(data);
      })
      .catch((failure) => {
        if (current) setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [year]);
  useEffect(() => {
    let current = true;
    setPoints([]);
    api("/trends/" + indicator)
      .then((data) => {
        if (current) setPoints(data);
      })
      .catch((failure) => {
        if (current) setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [indicator]);
  return (
    <section className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">QS Ranking Dashboard</p>
          <h1 tabIndex={-1}>Ranking overview</h1>
        </div>
        <label>
          Ranking edition
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {catalog.editions.map((edition) => (
              <option key={edition}>{edition}</option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {result && (
        <>
          <div className="summary">
            <article className="panel kpi kpi-rank">
              <h2>Recorded rank</h2>
              <strong>{result.rank}</strong>
              <small>QS World University Rankings {result.year}</small>
            </article>
            <article className="panel kpi kpi-score">
              <h2>Overall score</h2>
              <strong>{result.overall ?? "Unavailable"}</strong>
              {result.overall !== null && (
                <span className="meter" aria-hidden="true">
                  <span style={{ width: result.overall + "%" }} />
                </span>
              )}
            </article>
            <article className="panel kpi kpi-source">
              <h2>Source</h2>
              <p>{result.source}</p>
              <span className="tag">Sample ranking data</span>
              {result.lastChange && (
                <p className="meta">
                  {result.lastChange.action} by {result.lastChange.actor} ·{" "}
                  {new Date(result.lastChange.timestamp).toLocaleString()}
                </p>
              )}
            </article>
          </div>
          <div className="panel" id="trends">
            <div className="page-title chart-heading">
              <div>
                <h2>Indicator history</h2>
                <p>Gaps indicate unavailable observations.</p>
              </div>
              <label>
                Indicator
                <select
                  value={indicator}
                  onChange={(event) => setIndicator(event.target.value)}
                >
                  {catalog.indicators.map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <Trend
              points={points}
              label={
                catalog.indicators.find((item) => item.id === indicator)?.name ??
                "Indicator"
              }
            />
          </div>
          <div className="panel table-panel">
            <h2>Edition indicator scores</h2>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th scope="col">Indicator</th>
                    <th scope="col" className="col-lens">
                      QS lens
                    </th>
                    <th scope="col">Weight</th>
                    <th scope="col">Score</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.indicators.map((item) => (
                    <tr key={item.id}>
                      <td>{item.name}</td>
                      <td className="col-lens">{item.lens}</td>
                      <td>{weightText(result.weights[item.id])}</td>
                      <td>
                        <ScoreCell
                          value={
                            result.scores.find((score) => score.indicator === item.id)
                              ?.score ?? null
                          }
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
      {!error && !result && <p role="status">Loading ranking edition…</p>}
    </section>
  );
}

function History({ row }) {
  return (
    <details>
      <summary>Submission history ({row.history.length})</summary>
      <ol>
        {row.history.map((event, index) => (
          <li key={index}>
            <strong>{event.decision}</strong> · {event.actor} ·{" "}
            <time dateTime={event.timestamp}>
              {new Date(event.timestamp).toLocaleString()}
            </time>
            {event.note && <p>Correction note: {event.note}</p>}
            <p>
              {event.snapshot.value} {event.snapshot.unit} · {event.snapshot.evidence}
            </p>
          </li>
        ))}
      </ol>
    </details>
  );
}

function Record({ row, catalog, children }) {
  return (
    <article className="record">
      <div className="record-head">
        <h3>{catalog.indicators.find((item) => item.id === row.indicator)?.name}</h3>
        <span className={"tag status-" + row.status.toLowerCase()}>{row.status}</span>
      </div>
      <p>
        {row.office} · Edition {row.edition} · {row.value} {row.unit}
      </p>
      <p>Evidence reference: {row.evidence}</p>
      <History row={row} />
      {children}
    </article>
  );
}

function Workflow({ catalog, account, reviewing }) {
  const url = reviewing ? "/review" : "/submissions";
  const ownIndicators = catalog.indicators.filter((item) =>
    item.owners.includes(account.office),
  );
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    let current = true;
    api(url)
      .then((data) => {
        if (current) setRows(data);
      })
      .catch((failure) => {
        if (current) setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [url]);

  async function mutation(path, body, message) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api(path, body);
      setEdit(null);
      setNotice(message);
      setRows(await api(url));
      return true;
    } catch (failure) {
      setError(failure.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function submit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const body = Object.fromEntries(new FormData(form));
    if (
      !body.unit.trim() ||
      !body.evidence.trim() ||
      !body.value.trim() ||
      !Number.isFinite(Number(body.value)) ||
      Number(body.value) < 0
    ) {
      setError(
        "Enter a non-negative number, its unit and a fictional evidence reference.",
      );
      return;
    }
    body.edition = Number(body.edition);
    body.value = Number(body.value);
    if (
      await mutation(
        edit ? url + "/" + edit.id + "/resubmit" : url,
        body,
        edit ? "Correction resubmitted." : "Submission sent for review.",
      )
    )
      form.reset();
  }

  return (
    <section className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">QS evidence workflow</p>
          <h1 tabIndex={-1}>
            {reviewing ? "Coordinator Review" : "Departmental Submissions"}
          </h1>
          <p>
            {reviewing
              ? "Inspect fictional evidence references and record a review decision."
              : account.office + " office records"}
          </p>
        </div>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!reviewing && (
        <form className="panel" key={edit?.id ?? "new"} onSubmit={submit}>
          <h2>{edit ? "Correct returned submission" : "New submission"}</h2>
          <div className="form-grid">
            <label>
              Edition
              <select
                required
                name="edition"
                defaultValue={edit?.edition ?? catalog.editions[0]}
              >
                {catalog.editions.map((year) => (
                  <option key={year}>{year}</option>
                ))}
              </select>
            </label>
            <label>
              Indicator
              <select
                required
                name="indicator"
                defaultValue={edit?.indicator ?? ownIndicators[0]?.id}
              >
                {ownIndicators.map((item) => (
                  <option value={item.id} key={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Value
              <input
                required
                type="number"
                name="value"
                min="0"
                step="any"
                defaultValue={edit?.value}
              />
            </label>
            <label>
              Unit
              <input
                required
                name="unit"
                maxLength="60"
                defaultValue={edit?.unit}
                placeholder="e.g. faculty members"
              />
            </label>
          </div>
          <label>
            Fictional evidence reference
            <input
              required
              name="evidence"
              maxLength="180"
              defaultValue={edit?.evidence}
              placeholder="e.g. Demo HR summary F-26"
            />
          </label>
          <div className="actions">
            <button disabled={busy}>
              {edit ? "Resubmit correction" : "Submit for review"}
            </button>
            {edit && (
              <button type="button" className="secondary" onClick={() => setEdit(null)}>
                Cancel
              </button>
            )}
          </div>
        </form>
      )}
      <section className="panel">
        <h2>{reviewing ? "Awaiting decision" : "Office submission history"}</h2>
        {rows === null && !error && <p role="status">Loading submissions…</p>}
        {rows?.length === 0 && (
          <p>
            {reviewing ? "The review queue is empty." : "Your office has no submissions."}
          </p>
        )}
        {rows?.map((row) => (
          <Record key={row.id} row={row} catalog={catalog}>
            {reviewing ? (
              <ReviewActions
                busy={busy}
                onDecision={(decision, note) =>
                  mutation(
                    url + "/" + row.id,
                    { decision, note },
                    "Submission " + decision.toLowerCase() + ".",
                  )
                }
              />
            ) : (
              row.status === "Returned" && (
                <button
                  className="secondary"
                  onClick={() => {
                    setEdit(row);
                    requestAnimationFrame(() =>
                      document.querySelector("form input")?.focus(),
                    );
                  }}
                >
                  Correct and resubmit
                </button>
              )
            )}
          </Record>
        ))}
      </section>
    </section>
  );
}

function ReviewActions({ onDecision, busy }) {
  const [note, setNote] = useState("");
  return (
    <form
      className="decision"
      onSubmit={(event) => {
        event.preventDefault();
        if (note.trim()) onDecision("Returned", note.trim());
      }}
    >
      <label>
        Correction note
        <input
          value={note}
          onChange={(event) => setNote(event.target.value)}
          maxLength="180"
          placeholder="Required to return"
        />
      </label>
      <div className="actions">
        <button type="button" disabled={busy} onClick={() => onDecision("Approved", "")}>
          Approve
        </button>
        <button className="secondary" disabled={busy || !note.trim()}>
          Return for correction
        </button>
      </div>
    </form>
  );
}

const statusClass = (status) => "tag status-" + status.toLowerCase().replace(/\s+/g, "-");

function Owners({ account, catalog }) {
  const [year, setYear] = useState(catalog.editions[0]);
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  useEffect(() => {
    let current = true;
    setData(null);
    setError("");
    api("/coverage/" + year)
      .then((result) => {
        if (current) setData(result);
      })
      .catch((failure) => {
        if (current) setError(failure.message);
      });
    return () => {
      current = false;
    };
  }, [year]);
  const lenses = data ? [...new Set(data.rows.map((row) => row.lens))] : [];
  return (
    <section className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">Indicator data ownership</p>
          <h1 tabIndex={-1}>Data Owners</h1>
          <p>
            Which BU office supplies each QS indicator, and where its evidence stands for
            the selected edition.
          </p>
        </div>
        <label>
          Reporting edition
          <select value={year} onChange={(event) => setYear(Number(event.target.value))}>
            {catalog.editions.map((edition) => (
              <option key={edition}>{edition}</option>
            ))}
          </select>
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {!data && !error && <p role="status">Loading data owners…</p>}
      {data && (
        <>
          <div className="coverage-summary">
            {Object.entries(data.summary).map(([status, count]) => (
              <div className="panel stat" key={status}>
                <strong>{count}</strong>
                <span className={statusClass(status)}>{status}</span>
              </div>
            ))}
          </div>
          {lenses.map((lens) => (
            <section className="panel table-panel" key={lens}>
              <h2>{lens}</h2>
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th scope="col">Indicator</th>
                      <th scope="col">Weight</th>
                      <th scope="col">Evidence required</th>
                      <th scope="col">Owner offices and status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows
                      .filter((row) => row.lens === lens)
                      .map((row) => (
                        <tr key={row.id}>
                          <td>{row.name}</td>
                          <td>{weightText(row.weight)}</td>
                          <td>{row.evidence}</td>
                          <td>
                            <ul className="owners">
                              {row.owners.map((owner) => (
                                <li
                                  key={owner.office}
                                  className={
                                    owner.office === account.office ? "mine" : ""
                                  }
                                >
                                  <span>
                                    {owner.office}
                                    {owner.office === account.office && " (your office)"}
                                  </span>
                                  <span className={statusClass(owner.status)}>
                                    {owner.status}
                                  </span>
                                </li>
                              ))}
                            </ul>
                          </td>
                        </tr>
                      ))}
                  </tbody>
                </table>
              </div>
            </section>
          ))}
        </>
      )}
    </section>
  );
}

function Publish({ catalog, onSaved }) {
  const [year, setYear] = useState(String(catalog.editions[0]));
  const [current, setCurrent] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const creating = year === "new";
  useEffect(() => {
    let live = true;
    setCurrent(null);
    if (creating) {
      api("/rankings/" + catalog.editions[0])
        .then((data) => {
          if (live)
            setCurrent({
              rank: "",
              overall: null,
              source: "",
              scores: [],
              weights: data.weights,
            });
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    } else {
      api("/rankings/" + year)
        .then((data) => {
          if (live) setCurrent(data);
        })
        .catch((failure) => {
          if (live) setError(failure.message);
        });
    }
    return () => {
      live = false;
    };
  }, [year, creating, catalog.editions]);

  async function save(event) {
    event.preventDefault();
    setError("");
    setNotice("");
    const form = new FormData(event.currentTarget);
    const target = creating ? Number(form.get("year")) : Number(year);
    const fields = [
      ["overall", "Overall score"],
      ...catalog.indicators.map((item) => ["score-" + item.id, item.name + " score"]),
      ...catalog.indicators.map((item) => ["weight-" + item.id, item.name + " weight"]),
    ];
    const bad = fields.find(([name]) => {
      const text = String(form.get(name)).trim();
      return text !== "" && !Number.isFinite(Number(text));
    });
    if (!Number.isInteger(target)) return setError("Enter a four-digit edition year.");
    if (bad) return setError(bad[1] + " must be a number or left blank.");
    const read = (name) => {
      const text = String(form.get(name)).trim();
      return text === "" ? null : Number(text);
    };
    const weights = Object.fromEntries(
      catalog.indicators.map((item) => [item.id, read("weight-" + item.id)]),
    );
    const total = Object.values(weights).reduce((sum, value) => sum + (value ?? 0), 0);
    if (Math.abs(total - 100) > 0.01)
      return setError(
        "Methodology weights must add up to 100% (currently " + total + "%).",
      );
    const body = {
      weights,
      rank: form.get("rank"),
      overall: read("overall"),
      source: form.get("source"),
      scores: Object.fromEntries(
        catalog.indicators.map((item) => [item.id, read("score-" + item.id)]),
      ),
    };
    setBusy(true);
    try {
      await api("/rankings/" + target, body);
      await onSaved();
      setNotice("Edition " + target + (creating ? " created." : " updated."));
      if (creating) setYear(String(target));
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="content">
      <div className="page-title">
        <div>
          <p className="eyebrow">QS Coordinator</p>
          <h1 tabIndex={-1}>Published Results</h1>
          <p>
            Record each edition exactly as QS published it. Departmental values never
            change these figures.
          </p>
        </div>
        <label>
          Edition to edit
          <select value={year} onChange={(event) => setYear(event.target.value)}>
            {catalog.editions.map((edition) => (
              <option key={edition} value={String(edition)}>
                {edition}
              </option>
            ))}
            <option value="new">Add a new edition…</option>
          </select>
        </label>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && (
        <p className="notice" role="status">
          {notice}
        </p>
      )}
      {!current && !error && <p role="status">Loading edition…</p>}
      {current && (
        <form className="panel" key={year} onSubmit={save}>
          <h2>{creating ? "New edition" : "Edition " + year}</h2>
          {current.lastChange && (
            <p className="meta">
              Last {current.lastChange.action.toLowerCase()} by {current.lastChange.actor}{" "}
              · {new Date(current.lastChange.timestamp).toLocaleString()}
            </p>
          )}
          <p className="hint">
            Leave a score blank when QS did not publish it. Enter 0 only for a published
            zero.
          </p>
          <div className="form-grid">
            {creating && (
              <label>
                Edition year
                <input required name="year" type="number" min="2000" max="2100" />
              </label>
            )}
            <label>
              Rank or band
              <input
                required
                name="rank"
                maxLength="20"
                defaultValue={current.rank}
                placeholder="e.g. 801–850"
              />
            </label>
            <label>
              Overall score
              <input
                name="overall"
                inputMode="decimal"
                defaultValue={current.overall ?? ""}
                placeholder="Blank = unavailable"
              />
            </label>
            <label>
              Publication source
              <input
                required
                name="source"
                maxLength="180"
                defaultValue={current.source}
              />
            </label>
          </div>
          <div className="table-wrap">
            <table className="edit-table">
              <caption>
                Methodology weights must total 100%. Leave a weight blank for an indicator
                that was not part of this edition’s methodology.
              </caption>
              <thead>
                <tr>
                  <th scope="col">Indicator</th>
                  <th scope="col">Weight (%)</th>
                  <th scope="col">Published score (0–100)</th>
                </tr>
              </thead>
              <tbody>
                {catalog.indicators.map((item) => (
                  <tr key={item.id}>
                    <th scope="row">{item.name}</th>
                    <td>
                      <input
                        name={"weight-" + item.id}
                        aria-label={item.name + " weight"}
                        inputMode="decimal"
                        defaultValue={current.weights?.[item.id] ?? ""}
                        placeholder="Not used"
                      />
                    </td>
                    <td>
                      <input
                        name={"score-" + item.id}
                        aria-label={item.name + " score"}
                        inputMode="decimal"
                        defaultValue={
                          current.scores.find((score) => score.indicator === item.id)
                            ?.score ?? ""
                        }
                        placeholder="Unavailable"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="actions">
            <button disabled={busy}>
              {creating ? "Create edition" : "Save changes"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}

function App() {
  const [catalog, setCatalog] = useState(null);
  const [account, setAccount] = useState(null);
  const [ready, setReady] = useState(false);
  const [view, setView] = useState("home");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [errorCard, setErrorCard] = useState("");
  useEffect(() => {
    api("/bootstrap")
      .then((data) => {
        setCatalog(data);
        setAccount(data.account);
      })
      .catch((failure) => setError(failure.message))
      .finally(() => setReady(true));
  }, []);

  const focusHeading = () =>
    requestAnimationFrame(() => document.querySelector("main h1")?.focus());

  async function signIn(email, password, card) {
    setBusy(true);
    setError("");
    setErrorCard(card);
    try {
      const session = await api("/session", { email, password });
      setAccount(session.account);
      setView("home");
      focusHeading();
    } catch (failure) {
      setError(failure.message);
    } finally {
      setBusy(false);
    }
  }

  async function signOut() {
    setBusy(true);
    setError("");
    try {
      await api("/logout", {});
    } catch (failure) {
      setError(failure.message);
    } finally {
      setAccount(null);
      setView("home");
      setBusy(false);
      focusHeading();
    }
  }

  function navigate(target) {
    const module = modules.find((item) => item.id === target);
    if (module?.role && module.role !== account?.role) return;
    setView(target);
    focusHeading();
  }

  const reloadEditions = () =>
    api("/bootstrap").then((data) =>
      setCatalog((current) => ({ ...current, editions: data.editions })),
    );
  const current = [{ id: "home", label: "Home" }, ...modules].find(
    (item) => item.id === view,
  );
  const navItems = [
    { id: "home", label: "Home" },
    ...modules.filter((item) => !item.role || item.role === account?.role),
  ];

  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="site-header">
        <div className="topbar">
          <div className="wrap topbar-inner">
            <span>Bahria University · Quality Directorate Portal</span>
            <span>Course project prototype · fictional demo data</span>
          </div>
        </div>
        <div className="mainbar">
          <div className="wrap mainbar-inner">
            <button type="button" className="brand" onClick={() => navigate("home")}>
              <span className="brand-logo" aria-hidden="true" />
              <span className="brand-text">
                <span className="brand-name">Bahria University</span>
                <span className="brand-sub">QS World University Rankings Dashboard</span>
              </span>
            </button>
            {account && (
              <>
                <nav className="main-nav" aria-label="Main">
                  {navItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className={view === item.id ? "active" : ""}
                      aria-current={view === item.id ? "page" : undefined}
                      onClick={() => navigate(item.id)}
                    >
                      <span aria-hidden="true">{NavIcons[item.id]}</span>
                      {item.label}
                    </button>
                  ))}
                </nav>
                <div className="user-area">
                  <span className="user-chip" aria-label={"Signed in as " + account.name}>
                    <span className="avatar" aria-hidden="true">
                      {account.name.charAt(0)}
                    </span>
                    <span>
                      <strong>{account.name}</strong>
                      <small>{account.label}</small>
                    </span>
                  </span>
                  <button
                    type="button"
                    className="signout"
                    disabled={busy}
                    onClick={signOut}
                  >
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </header>
      {error && (account || !ready) && (
        <p className="error global" role="alert">
          {error}
        </p>
      )}
      {!ready && (
        <main id="main" className="page">
          <p className="wrap" role="status">
            Loading…
          </p>
        </main>
      )}
      {ready && !account && (
        <SignIn
          catalog={catalog}
          onSignIn={signIn}
          busy={busy}
          error={error}
          errorCard={errorCard}
        />
      )}
      {ready && account && (
        <main id="main" className="page" aria-busy={busy}>
          <div className="wrap">
            {view !== "home" && (
              <p className="crumbs">
                Home <span aria-hidden="true">›</span> <strong>{current?.label}</strong>
              </p>
            )}
            {view === "home" && (
              <Home
                key={account.id}
                account={account}
                catalog={catalog}
                navigate={navigate}
              />
            )}
            {view === "rankings" && <Rankings key={account.id} catalog={catalog} />}
            {view === "owners" && (
              <Owners key={account.id} account={account} catalog={catalog} />
            )}
            {account.role === "department" && view === "submissions" && (
              <Workflow key={account.id} account={account} catalog={catalog} />
            )}
            {account.role === "coordinator" && view === "review" && (
              <Workflow key={account.id} reviewing account={account} catalog={catalog} />
            )}
            {account.role === "coordinator" && view === "publish" && (
              <Publish key={account.id} catalog={catalog} onSaved={reloadEditions} />
            )}
          </div>
        </main>
      )}
      <footer className="site-footer">
        <div className="wrap footer-inner">
          <p className="footer-brand">
            Bahria University · Quality Directorate Portal · QS World University Ranking
            Dashboard
          </p>
          <p>Software Quality Assurance · BS (CS) – 8A · Group 5</p>
          <p className="footer-note">{DISCLAIMER}</p>
        </div>
      </footer>
    </>
  );
}
const NavIcons = Object.fromEntries(
  Object.entries({
    home: "M3 11l9-7 9 7v9a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z",
    rankings: "M4 20V10m6 10V4m6 16v-7m4 7H2",
    owners:
      "M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zm8 0a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-3 3-5 6-5s6 2 6 5m0-4c1-1 2-1 3-1 3 0 5 2 5 5",
    submissions: "M6 3h9l4 4v14H6zM14 3v5h5M9 13h7M9 17h5",
    review: "M4 12l5 5L20 6",
    publish: "M5 4h14v16H5zM9 9h6M9 13h6M9 17h3",
  }).map(([key, d]) => [
    key,
    <svg
      key={key}
      viewBox="0 0 24 24"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={d} />
    </svg>,
  ]),
);
createRoot(document.getElementById("root")).render(<App />);
