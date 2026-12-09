# Traceability matrix
Group 5 · Assignment 2 · Artifact version 1.3.0

| Assignment 1 objective | Story | Use case and specification in 03 | Screen / API action | Verification |
|---|---|---|---|---|
| O1 · Present published results by edition | S01 | UC01 | Ranking overview · GET /api/rankings/:year | V01, V02, V05 |
| O2 · Show changes in comparable indicator scores | S02 | UC02 | Indicator History · GET /api/trends/:indicator | V02 |
| O3 · Trace departmental data through review | S03 | UC03 | Department form · POST /api/submissions | V03, V04, V05 |
| O3 · Trace departmental data through review | S04 | UC04 | Coordinator Review · POST /api/review/:id with Returned | V04, V05 |
| O3 · Trace departmental data through review | S05 | UC05 | Correction form · POST /api/submissions/:id/resubmit | V03, V04, V05 |
| O3 · Trace departmental data through review | S06 | UC06 | Coordinator Review · POST /api/review/:id with Approved | V04, V05 |
| O1 · Present published results by edition | S09 | UC09 | Published Results · POST /api/rankings/:year | V08, V06 |
| O3 · Trace departmental data through review | S08 | UC08 | Data Owners · GET /api/coverage/:year · owner rule on POST /api/submissions | V07, V06 |
| O1 · Present published results by edition | S01, S09 | UC01, UC09 | Rankings weight column, Published Results weights · edition_weights table | V09, V08, V06 |
| O1, O3 · Results and data traced per role | S10 | UC10 | Role Home · GET /api/dashboard | V09, V06 |
| O4 · Enforce role permissions | S03–S10 | UC03–UC10 | Sign-in page (email and password on each role card), Sign out, role menu · POST /api/session, POST /api/logout and protected API routes | V04, V05, V06, V07, V08, V09 |

V06 also checks the integrated browser flow for O1 through O4, including Published Results and Data Owners, against the Express server.

[Stories](01-stories-and-scenarios.md) · [Diagram](02-use-case.svg) · [Specifications](03-use-case-specifications.md) · [Verification](05-verification.md)

