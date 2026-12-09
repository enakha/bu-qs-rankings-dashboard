import assert from "node:assert/strict";
import { mkdtempSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { once } from "node:events";
import { chromium } from "playwright-core";

const folder = mkdtempSync(join(tmpdir(), "bu-qs-browser-"));
let server;
let browser;
try {
  const externalUrl = process.env.QS_BROWSER_URL;
  if (!externalUrl) {
    const { startServer } = await import("../src/server.mjs");
    server = startServer({ file: join(folder, "smoke.sqlite"), port: 0 });
    if (!server.listening) await once(server, "listening");
  }
  const origin = externalUrl || "http://127.0.0.1:" + server.address().port;
  browser = await chromium.launch({ channel: "chrome", headless: true });
  const page = await browser.newPage({
    baseURL: origin,
    viewport: { width: 1280, height: 820 },
  });
  page.setDefaultTimeout(10000);

  const signInHeading = page.getByRole("heading", {
    level: 1,
    name: "Sign in to the QS Rankings Dashboard",
  });
  const signIn = async (title, office) => {
    await signInHeading.waitFor();
    if (office) await page.getByLabel("Your office").selectOption(office);
    await page.getByLabel(title + " password").fill("Demo@2026");
    await page.getByRole("button", { name: "Sign in as " + title }).click();
    await page.getByRole("button", { name: "Sign out" }).waitFor();
    await page.locator("main h1").waitFor();
  };
  const signOut = async () => {
    await page.getByRole("button", { name: "Sign out" }).click();
    await signInHeading.waitFor();
  };
  const open = (name) => page.getByRole("button", { name, exact: true }).click();
  const noOverflow = () =>
    page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

  // Sign-in page: three role cards, desktop and mobile layout, keyboard access, and no
  // data endpoint called before sign-in (S07).
  const apiCalls = [];
  const recordApi = (request) => {
    const path = new URL(request.url()).pathname;
    if (path.startsWith("/api/")) apiCalls.push(path);
  };
  page.on("request", recordApi);
  await page.goto(origin);
  await signInHeading.waitFor();
  await page.waitForLoadState("networkidle");
  page.off("request", recordApi);
  assert.deepEqual(apiCalls, ["/api/bootstrap"]);
  const cards = page.locator(".role-card");
  const checkLayout = async (width, columns) => {
    await page.setViewportSize({ width, height: 844 });
    assert.equal(await cards.count(), 3);
    assert(await noOverflow());
    const boxes = await cards.evaluateAll((items) =>
      items.map((item) => item.getBoundingClientRect()),
    );
    assert(boxes.every((box) => box.left >= 0 && box.right <= width));
    assert.equal(new Set(boxes.map((box) => Math.round(box.left))).size, columns);
  };
  await checkLayout(1280, 3);
  await checkLayout(390, 1);
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  assert(await skip.evaluate((link) => document.activeElement === link));
  await page.setViewportSize({ width: 1280, height: 820 });

  // UC07: each role card has its email filled in; a wrong password is refused with one
  // message on that card and creates no session.
  assert.equal(
    await page.getByLabel("Management email").inputValue(),
    "management@qs-demo.example",
  );
  await page.getByLabel("Your office").selectOption("hr");
  assert.equal(
    await page.getByLabel("Office Focal Person email").inputValue(),
    "hr@qs-demo.example",
  );
  await page.getByLabel("Office Focal Person password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in as Office Focal Person" }).click();
  await page
    .locator(".role-card", { hasText: "Office Focal Person" })
    .getByText("Email or password is incorrect.")
    .waitFor();
  assert.equal(await page.getByRole("button", { name: "Sign out" }).count(), 0);
  await page.getByLabel("Office Focal Person password").fill("");
  assert.equal((await (await page.request.get("/api/bootstrap")).json()).account, null);
  assert.equal((await page.request.get("/api/dashboard")).status(), 401);

  // Management: home overview, rankings with per-edition weights, read-only API.
  await signIn("Management");
  await page.getByText("801–850", { exact: true }).waitFor();
  await open("Rankings");
  const year = page.getByLabel("Ranking edition");
  const citations = page.getByRole("row", { name: /Citations per Faculty/ });
  await year.selectOption("2023");
  await page.getByText("1201–1400", { exact: true }).waitFor();
  await citations.getByRole("cell", { name: "0", exact: true }).waitFor();
  await page
    .getByRole("row", { name: /Academic Reputation/ })
    .getByRole("cell", { name: "40%" })
    .waitFor();
  await page
    .getByRole("row", { name: /^Sustainability/ })
    .getByRole("cell", { name: "Not used" })
    .waitFor();
  await page.getByText("2024: Unavailable", { exact: false }).waitFor();
  assert.equal(await page.locator(".trend-point").count(), 3);
  assert.equal(await page.locator(".trend-line").count(), 1);
  await year.selectOption("2024");
  await citations.getByRole("cell", { name: "Unavailable", exact: true }).waitFor();
  await year.selectOption("2026");
  await page.getByText("801–850", { exact: true }).waitFor();
  await page
    .getByRole("row", { name: /Academic Reputation/ })
    .getByRole("cell", { name: "30%" })
    .waitFor();
  assert.equal(await page.getByRole("button", { name: "Review Queue" }).count(), 0);
  const denied = await page.request.post("/api/submissions", {
    data: { edition: 2026, indicator: "FSR", value: 12, unit: "staff", evidence: "x" },
  });
  assert.equal(denied.status(), 403);
  const deniedApproval = await page.request.post("/api/review/DEMO-REGISTRAR", {
    data: { decision: "Approved" },
  });
  assert.equal(deniedApproval.status(), 403);
  await signOut();
  assert.equal((await page.request.get("/api/dashboard")).status(), 401);

  // Registrar: home lists owned indicators; submit a record.
  await signIn("Office Focal Person", "registrar");
  await page.getByRole("heading", { name: "Your indicators · edition 2026" }).waitFor();
  await page.getByRole("button", { name: "Submit data" }).click();
  await page.getByLabel("Value", { exact: true }).fill("0");
  await page.getByLabel("Unit", { exact: true }).fill("faculty members");
  await page.getByLabel("Fictional evidence reference").fill("Browser smoke record");
  await page.getByRole("button", { name: "Submit for review" }).click();
  await page.getByText("Submission sent for review.").waitFor();
  await signOut();

  // Coordinator: home shows the queue; return the record with a note.
  await signIn("QS Coordinator");
  await page.getByRole("heading", { name: "Office progress · edition 2026" }).waitFor();
  await page.getByRole("button", { name: "Open review queue" }).click();
  const item = page
    .getByRole("article")
    .filter({ hasText: "Evidence reference: Browser smoke record" });
  await item.getByLabel("Correction note").fill("Supply the reporting period");
  await item.getByRole("button", { name: "Return for correction" }).click();
  await page.getByText("Submission returned.").waitFor();
  await signOut();

  // Registrar: home flags the returned record; correct and resubmit.
  await signIn("Office Focal Person", "registrar");
  await page.getByText("Coordinator note: Supply the reporting period").waitFor();
  await page.getByRole("button", { name: "Correct now" }).click();
  await item.getByRole("button", { name: "Correct and resubmit" }).click();
  await page
    .getByLabel("Fictional evidence reference")
    .fill("Browser smoke record, 2026");
  await page.getByRole("button", { name: "Resubmit correction" }).click();
  await page.getByText("Correction resubmitted.").waitFor();
  await signOut();

  // Coordinator: approve, then publish a new edition with weights.
  await signIn("QS Coordinator");
  await open("Review Queue");
  await item.getByRole("button", { name: "Approve", exact: true }).click();
  await page.getByText("Submission approved.").waitFor();
  await open("Published Results");
  await page.getByLabel("Edition to edit").selectOption("new");
  await page.getByLabel("Edition year").fill("2027");
  assert.equal(await page.getByLabel("Academic Reputation weight").inputValue(), "30");
  await page.getByLabel("Rank or band").fill("751–760");
  await page.getByLabel("Publication source").fill("Browser smoke edition");
  await page.getByLabel("Citations per Faculty score").fill("0");
  await page.getByLabel("Academic Reputation weight").fill("25");
  await page.getByRole("button", { name: "Create edition" }).click();
  await page.getByText("must add up to 100%").waitFor();
  await page.getByLabel("Academic Reputation weight").fill("30");
  await page.getByRole("button", { name: "Create edition" }).click();
  await page.getByText("Edition 2027 created.").waitFor();
  await open("Rankings");
  await page.getByLabel("Ranking edition").selectOption("2027");
  await page.getByText("751–760", { exact: true }).waitFor();
  await open("Data Owners");
  await page.getByLabel("Reporting edition").selectOption("2026");
  await page
    .getByRole("row", { name: /Faculty Student Ratio/ })
    .locator("li", { hasText: "Registrar" })
    .getByText("Approved")
    .waitFor();
  await signOut();

  // Registrar: approved record keeps its full history.
  await signIn("Office Focal Person", "registrar");
  await open("My Submissions");
  await item.locator(".status-approved").waitFor();
  await item.getByText("Submission history (4)").click();
  await item.getByText("Correction note: Supply the reporting period").waitFor();
  await signOut();

  // HR: sees only its own office and indicators.
  await signIn("Office Focal Person", "hr");
  await open("My Submissions");
  await page.getByText("HR office records").waitFor();
  await page.getByText("Your office has no submissions.").waitFor();
  assert.equal(await page.locator("select[name=indicator] option").count(), 3);

  // Mobile layout of a signed-in page.
  await open("Home");
  await page.setViewportSize({ width: 390, height: 844 });
  assert(await noOverflow());
  await page.keyboard.press("Tab");
  assert(await page.evaluate(() => document.activeElement !== document.body));
  console.log(
    "V06 passed: sign-in and sign-out, role home pages, per-edition weights, rankings and trend gaps, read-only management, full review workflow, published results, data owners, office isolation and mobile layout.",
  );
} finally {
  await browser?.close();
  if (server?.listening)
    await new Promise((resolve, reject) =>
      server.close((error) => (error ? reject(error) : resolve())),
    );
  rmSync(folder, { recursive: true, force: true });
}
