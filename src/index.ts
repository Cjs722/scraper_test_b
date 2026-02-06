import "dotenv/config";
import Steel from "steel-sdk";
import { chromium, Browser, Page } from "playwright";

type UpdateRow = { text: string };

const ADDRESS = "100 Main St";
const CASE_ID = "19-03802";
const DEBUG = process.env.DEBUG === "1";

function mustGetEnv(name: string): string {
  const v = process.env[name];
  if (!v) throw new Error(`Missing env var: ${name}`);
  return v;
}

async function maybeScreenshot(page: Page, path: string) {
  if (!DEBUG) return;
  await page.screenshot({ path, fullPage: true });
}

async function getSteelPage(browser: Browser): Promise<Page> {
  const ctx = browser.contexts()[0];
  if (!ctx) throw new Error("No browser contexts found from Steel session.");
  const pages = ctx.pages();
  return pages.length > 0 ? pages[0] : await ctx.newPage();
}

async function clickAddressLookup(page: Page) {
  const link = page.getByRole("link", { name: /address lookup/i }).first();
  await link.waitFor({ state: "visible", timeout: 15000 });

  const href = await link.getAttribute("href");
  if (!href) throw new Error("Address Lookup link has no href");

  const url = new URL(href, page.url()).toString();
  await page.goto(url, { waitUntil: "domcontentloaded" });
}

async function searchAddress(page: Page, address: string) {
  const input =
    page
      .getByRole("textbox", { name: /address/i })
      .first()
      .or(page.getByPlaceholder(/address/i).first())
      .or(page.locator('input[type="text"]').first());

  await input.waitFor({ state: "visible", timeout: 15000 });

  await input.fill("");
  await input.type(address, { delay: 40 });

  // The site shows a suggestion/result row containing the address; click it.
  const suggestion = page.getByText(new RegExp(address.replace(/\./g, "\\."), "i")).first();
  await suggestion.waitFor({ state: "visible", timeout: 15000 });
  await suggestion.click({ force: true });

  await page.waitForLoadState("domcontentloaded");
}

async function expandAccordionsAndOpenCase(page: Page) {
  await page.waitForLoadState("domcontentloaded");

  const casesHeader = page.getByText(/cases\s*\(\s*1\s*\)/i).first();
  await casesHeader.waitFor({ state: "visible", timeout: 20000 });

  // Expand CASES if collapsed (toggle shows "+")
  const toggle = page.locator("a.lookup-toggle-button").first();
  if (await toggle.count()) {
    const t = (await toggle.innerText()).replace(/\s+/g, "").trim();
    if (t.includes("+")) await toggle.click({ force: true });
  }

  // Click "*Junk Vehicles [ + Case 19-03802 ]" row
  const caseLink = page
    .locator("div.lookup-block a")
    .filter({ has: page.locator("h3.lookup-project-title") })
    .filter({ hasText: /junk vehicles/i })
    .filter({ has: page.locator("span.project-case-id-wrapper", { hasText: new RegExp(CASE_ID, "i") }) })
    .first();

  await caseLink.waitFor({ state: "visible", timeout: 20000 });
  await caseLink.scrollIntoViewIfNeeded();
  await caseLink.click({ force: true });

  // Wait for the updates/details view to appear
  await page
    .getByText(/case archived|case started|updates/i)
    .first()
    .waitFor({ state: "visible", timeout: 20000 });
}

async function collectUpdateRows(page: Page): Promise<UpdateRow[]> {
  const anchor = page.getByText(/case archived|case started/i).first();
  await anchor.waitFor({ timeout: 15000 });

  // If there is a table, read rows
  const table = page.locator("table").filter({ has: page.getByText(/case archived|case started/i) }).first();
  if (await table.count()) {
    const rows = table.locator("tr");
    const out: UpdateRow[] = [];
    for (let i = 0; i < (await rows.count()); i++) {
      const text = (await rows.nth(i).innerText()).replace(/\s+/g, " ").trim();
      if (/^case\s+(archived|started)\b/i.test(text)) out.push({ text });
    }
    return out;
  }

  // Fallback: grab nearby lines and filter to update lines
  const container = anchor.locator("xpath=ancestor-or-self::*[self::section or self::div][1]");
  const text = (await container.innerText()).replace(/\r/g, "");
  const lines = text
    .split("\n")
    .map(l => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);

  return lines
    .filter(l => /^case\s+(archived|started)\b/i.test(l))
    .map(l => ({ text: l }));
}

function assertContainsRequired(rows: UpdateRow[]) {
  const all = rows.map(r => r.text).join("\n");
  const required = [
    "Case Archived on 10/11/2019 at 8:15 AM",
    "Case Started on 07/25/2019 at 9:30 AM",
  ];
  const missing = required.filter(s => !all.includes(s));
  if (missing.length) {
    throw new Error(
      `Did not find required update lines:\n` +
        missing.map(m => `- ${m}`).join("\n") +
        `\n\nCaptured rows:\n${all}`
    );
  }
}

async function main() {
  const steelApiKey = mustGetEnv("STEEL_API_KEY");
  const targetUrl = mustGetEnv("TARGET_URL");

  const client = new Steel({ steelAPIKey: steelApiKey });
  const session = await client.sessions.create({});

  const browser = await chromium.connectOverCDP(
    `wss://connect.steel.dev?apiKey=${steelApiKey}&sessionId=${session.id}`
  );

  try {
    const page = await getSteelPage(browser);

    await page.goto(targetUrl, { waitUntil: "domcontentloaded" });
    await clickAddressLookup(page);

    await searchAddress(page, ADDRESS);

    // SPA signal that lookup results rendered
    await page.getByText(/cases\s*\(\s*1\s*\)/i).first().waitFor({ state: "visible", timeout: 20000 });

    if (DEBUG) {
      console.log("After address search URL:", page.url());
      console.log("Frames on page:", page.frames().map(f => f.url()));
    }

    await maybeScreenshot(page, "debug-results.png");

    await expandAccordionsAndOpenCase(page);
    await page.waitForTimeout(300);

    const rows = await collectUpdateRows(page);

    //displays all captured rows for debugging
    //console.log("=== UPDATE ROWS (raw) ===");
    //for (const r of rows) console.log(r.text);

    assertContainsRequired(rows);

    // success output
    console.log("\n✅ Required lines found:");
    rows.forEach(r => console.log(r.text));
  } finally {
    // Release resources reliably even if one close/release fails
    try {
      await browser.close();
    } finally {
      await client.sessions.release(session.id);
    }
  }
}

main().catch((err) => {
  console.error("❌ Scrape failed:", err);
  process.exit(1);
});
