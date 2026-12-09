# Use case specifications
Group 5 · Assignment 2 · Artifact version 1.3.0

## UC01 — View ranking edition
- **Actor and trigger:** Any demo account chooses an edition.
- **Preconditions:** The server session identifies a demo account and the selected edition exists.
- **Main flow:** Open the ranking module → choose the edition → retrieve the recorded results → show rank, scores, source and the edition's methodology weights.
- **Alternative flows:** Display rank bands verbatim. Show Unavailable for a missing score and 0 for a zero. Show Not used for an indicator outside that edition's methodology (for example Sustainability in 2023).
- **Exception flows:** An unknown edition returns 404. A missing session returns 401.
- **Postconditions:** The selected read-only result is displayed. Stored rankings are unchanged.

## UC02 — View indicator trend
- **Actor and trigger:** Any demo account selects an indicator.
- **Preconditions:** The user has a demo session and the indicator exists in the catalog.
- **Main flow:** Select an indicator → retrieve observations ordered by edition → render the chart with a text summary.
- **Alternative flows:** Start a new line segment after a missing observation. Plot zero at the baseline. An all-missing series contains no points.
- **Exception flows:** An unknown indicator returns 404. The screen reports request errors.
- **Postconditions:** The series and gaps are visible. Data is unchanged.

## UC03 — Submit departmental data
- **Actor and trigger:** A department focal person chooses Submit for review.
- **Preconditions:** A department session exists; an edition and indicator are available.
- **Main flow:** Enter edition, indicator, value, unit and evidence → validate → save with the session’s office → append a Submitted event.
- **Alternative flows:** A valid zero is accepted. The same office can submit a different record for the same edition.
- **Exception flows:** Invalid or missing inputs return 400. Disallowed roles return 403. An indicator the office does not own (Assignment 1 Section 11.2) returns 403; the form lists only the office's own indicators.
- **Postconditions:** The record is Submitted, appears in the office history and is visible in the coordinator queue.

## UC04 — Return a submission
- **Actor and trigger:** QS Coordinator chooses Return for correction.
- **Preconditions:** The record exists and is Submitted or Resubmitted.
- **Main flow:** Inspect value and evidence reference → enter a correction note → save Returned status and a review event.
- **Alternative flows:** The Coordinator can choose approval instead (UC06).
- **Exception flows:** Blank notes return 400. Missing records return 404. Invalid state changes return 409. Other roles return 403.
- **Postconditions:** The record leaves the queue; the owning office sees the note and may correct it.

## UC05 — Correct and resubmit
- **Actor and trigger:** The owning department focal person selects Correct and resubmit.
- **Preconditions:** Their session office matches the record office and the record is Returned.
- **Main flow:** Open the record → update values or evidence → validate → save as Resubmitted → append a new event with a snapshot.
- **Alternative flows:** A user can cancel and leave the original record unchanged.
- **Exception flows:** Other-office or missing records return 404, checked before any other rule so another office cannot learn that a record exists. Invalid input returns 400. Incorrect state returns 409. Changing to an indicator the office does not own returns 403.
- **Postconditions:** The record is back in the queue and all earlier snapshots and notes remain visible.

## UC06 — Approve a submission
- **Actor and trigger:** QS Coordinator chooses Approve.
- **Preconditions:** The record is Submitted or Resubmitted.
- **Main flow:** Inspect the submission → confirm Approve by selecting the button → store the Approved event with actor and time.
- **Alternative flows:** Approval works after initial submission or after resubmission. The Coordinator can return it with a note via UC04.
- **Exception flows:** An already approved or returned record returns 409. An unauthorized role returns 403.
- **Postconditions:** Approved record leaves the review queue and the owning office can see its full history. Published rankings are unchanged.

## UC07 — Sign in and sign out
- **Actor and trigger:** A person opens the site and signs in on a role card, or selects Sign out.
- **Preconditions:** The local prototype is running.
- **Main flow:** Choose the Management, QS Coordinator or Office Focal Person card (and the office); the card shows that demo account's email → enter the password → select Sign In → the server checks the email and password, creates a session and sets an HTTP-only cookie → the role's Home page opens with only that role's menu items. Sign out deletes the server session and clears the cookie → the sign-in page returns.
- **Alternative flows:** Signing in again replaces (rotates) the previous session. The email may be typed in any letter case. The pre-filled email may be edited to sign in as another demo account.
- **Exception flows:** A blank email or password returns 400. A wrong password or an unknown email returns 401 with the same message, "Email or password is incorrect.", shown on that card, so the response does not reveal which accounts exist; no session is created. Any protected request without a valid session, including after sign out, returns 401. A disallowed role returns 403.
- **Postconditions:** The role and office come only from the server session.

## UC08 — View indicator data owners
- **Actor and trigger:** Any demo account opens Data Owners and chooses a reporting edition.
- **Preconditions:** The user has a demo session and the edition exists.
- **Main flow:** Retrieve the indicator catalog with QS lens, weight, required evidence and owner offices → for each owner office find its latest submission for the edition → show status per owner and a status summary.
- **Alternative flows:** An owner with no record shows Not submitted. A focal person's own office is highlighted.
- **Exception flows:** An unknown edition returns 404. A missing session returns 401.
- **Postconditions:** Ownership and coverage are displayed without submitted values. Data is unchanged.

## UC09 — Maintain published results
- **Actor and trigger:** QS Coordinator saves an edition on Published Results.
- **Preconditions:** A coordinator session exists.
- **Main flow:** Choose an existing edition or Add a new edition (pre-filled with the latest weights) → enter rank or band, overall score, source, methodology weights and indicator scores → validate → create or update the edition, its weights and scores → record the actor, action and time.
- **Alternative flows:** A blank score is saved as unavailable. A new edition appears in every edition selector.
- **Exception flows:** A year outside 2000–2100, a blank rank or source, a score outside 0–100, a non-numeric score or weight, an unknown indicator, weights that do not total 100%, or a score for an indicator with no weight returns 400. Any other role returns 403.
- **Postconditions:** Rankings and trends show the saved figures with "Created/Updated by" and time. Departmental submissions are unchanged.

## UC10 — View role home
- **Actor and trigger:** Any signed-in user opens Home (shown automatically after sign-in).
- **Preconditions:** A valid session exists.
- **Main flow:** Retrieve the role overview for the latest edition → Management: rank, overall score and change from the previous edition, evidence approved, indicator changes → Coordinator: records awaiting review, returned, approved and not submitted, and progress per office → Focal person: owned indicators with status and returned records with the coordinator's note.
- **Alternative flows:** With only one edition, Management sees no change values. A focal person with nothing returned sees no correction panel.
- **Exception flows:** No session returns 401.
- **Postconditions:** Read-only overview; data is unchanged. Buttons lead to the review queue, submissions, rankings or published results.