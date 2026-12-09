# BU Quality Directorate Portal — Assignment 2

**Assigned module:** QS World University Ranking Dashboard  
**Class:** BS (CS) – 8A · Group 5

| Member         | Enrollment    |
| -------------- | ------------- |
| Innara Shahzad | 01-134231-031 |
| Adan Ahmed     | 01-134231-005 |
| Neha Aqeel     | 01-134222-117 |

## Setup and launch

Install Node.js 24 or newer. In Windows PowerShell, run from this project folder:

```powershell
npm.cmd install
npm.cmd run build
npm.cmd test
npm.cmd start
```

In macOS or Linux, use `npm` in place of `npm.cmd`. Open **http://127.0.0.1:4173** in Chrome. Keep the terminal running while you demonstrate. The initial installation needs npm registry access. The built site runs locally and uses no network services. SQLite creates `data/qs.sqlite` automatically. It seeds four fictional ranking editions and a sample departmental submission. A restart reopens the same file. Set `QS_DB` to a different database path to start a separate demo with fresh data.

To run the browser smoke test with Chrome installed, build the site and run `npm.cmd run test:browser`. It starts its own Express server on a free loopback port and uses a temporary SQLite file.

## Development checks

Run these from the project directory after installing dependencies:

- `npm.cmd run lint` checks JavaScript, JSX, React hooks, and the tests.
- `npm.cmd run format -- <changed-files>` formats the files you changed.
- `npm.cmd run format:check -- <changed-files>` verifies their formatting.
- `npm.cmd test` runs the API, data, and persistence checks.
- `npm.cmd run build` followed by `npm.cmd run test:browser` checks the built site in Chrome at desktop and mobile widths, including ranking data, department workflow, and read-only access.

The browser command starts an isolated Express instance by default. Set
`QS_BROWSER_URL` only when targeting a separate demo server with a disposable
database. The workflow test creates and approves a record.

## Short walkthrough

1. Open the site. The **sign-in page** shows three roles: **Management**, **QS Coordinator** and **Office Focal Person** (choose Registrar, ORIC, HR, Career and Alumni, or Sustainability and Estates). Each card shows its demo email already filled in; type the password **Demo@2026** and press **Sign In**. The demo accounts are fictional (emails end in `@qs-demo.example`, for example `registrar@qs-demo.example`), and every account uses that same demo password. A wrong password shows "Email or password is incorrect." **Sign out** (top right) ends the session.
2. Sign in as **Management**. Home shows the 2026 rank and score with the change since 2025, evidence approved and indicator changes. Open **Rankings**, switch to 2023: weights follow that edition (Academic Reputation 40%, Sustainability *Not used*), Citations per Faculty is a real 0 in 2023 and unavailable in 2024, and the chart leaves a gap.
3. Sign out and sign in as the **Registrar** office. Home lists its three indicators and their status. Select **Submit data**, enter a value, unit and fictional evidence reference.
4. Sign in as the **QS Coordinator**. Home shows records awaiting review and each office's progress. **Open review queue** and return the record with a correction note.
5. Sign in as the Registrar again. Home shows the returned record and the note; **Correct now** opens it for correction and resubmission.
6. As the Coordinator, approve it. Open **Published Results** to edit an edition or **Add a new edition…**: weights must total 100%, a blank weight means "not in this edition's methodology", a blank score means unavailable and 0 means a published zero.
7. **Data Owners** shows which office supplies each indicator and its status for the chosen edition. Sign in as another office (for example HR) to confirm it cannot see the Registrar's records and can only submit its own indicators.

The server checks the email and password, then creates a real server-side session with an HTTP-only cookie; the API derives the role and office from that session. This local demo is intended for fictional data and loopback access.
## Assignment references

The scope and stack are based on the supplied Group 5 Assignment 1 report (`sqa (2).pdf`). The deliverables follow the Assignment 2 brief. The supplied portal screenshot and campus photo informed the navy header, blurred campus backdrop and glass role cards.

## Project files and submission documents

- `src/` React interface, Express adapter, API routing, SQLite workflow and chart helper.
- `data/` Fictional seed data and the generated SQLite file.
- `tests/` Automated API dispatcher, workflow, chart and persistence cases.
- [Stories and scenarios](docs/01-stories-and-scenarios.md)
- [Rendered UML diagram](docs/02-use-case.svg) and [editable PlantUML](docs/02-use-case.puml)
- [Use case specifications](docs/03-use-case-specifications.md)
- [Traceability matrix](docs/04-traceability.md)
- [Expected and actual verification results](docs/05-verification.md)
- [Defect log](docs/06-defect-log.md)
- Reviews: [stories](docs/reviews/stories-report.md), [diagram](docs/reviews/diagram-report.md), [specifications](docs/reviews/specifications-report.md), [prototype](docs/reviews/prototype-report.md). Each report links to its peer checklist.

Published sample rankings are stored separately from departmental submissions. The project covers the QS World University Rankings module. Production portal integration, scraping, submissions to QS and QS subject rankings are outside the project scope.
