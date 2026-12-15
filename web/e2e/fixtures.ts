import { test as base, expect, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

let n = 0;
export const uniq = (p: string) => `${p}-${Date.now().toString(36)}${(n++).toString(36)}@example.com`;

/** Every test: fail on console errors and on any 5xx response. */
export const test = base.extend<{ guard: void }>({
  guard: [async ({ page }, use) => {
    const problems: string[] = [];
    page.on("console", (m) => { if (m.type() === "error") problems.push(`console: ${m.text()}`); });
    page.on("pageerror", (e) => problems.push(`pageerror: ${e.message}`));
    page.on("response", (r) => { if (r.status() >= 500) problems.push(`${r.status()} ${r.url()}`); });
    await use();
    expect(problems, problems.join("\n")).toEqual([]);
  }, { auto: true }],
});
export { expect };

export async function signIn(page: Page, email: string, name = "Test Person") {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Your name").fill(name);
  await page.getByRole("button", { name: "Email me a sign-in link" }).click();
  await page.getByRole("link", { name: "Open sign-in link" }).click();
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(/\/(dashboard|groups|friends)/);
}

export async function createGroup(page: Page, name: string, emails: string[] = []) {
  await page.goto("/groups/new");
  await page.getByLabel("Group name").fill(name);
  if (emails.length) await page.getByLabel("Invite people").fill(emails.join(", "));
  await page.getByRole("button", { name: "Create group" }).click();
  await page.waitForURL(/\/groups\/[0-9a-f-]{36}$/);
  return page.url();
}

export async function addExpense(page: Page, groupUrl: string, desc: string, amount: string) {
  await page.goto(groupUrl);
  await page.getByRole("link", { name: "Add expense" }).last().click();
  await page.getByLabel("What was it for?").fill(desc);
  await page.getByLabel("Amount").fill(amount);
  await page.getByRole("button", { name: "Save expense" }).click();
  await page.waitForURL(groupUrl);
}

/** WCAG 2.1 AA scan of the current page. */
export async function axe(page: Page) {
  const r = await new AxeBuilder({ page: page as any }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"]).analyze();
  expect(r.violations.map((v) => `${v.id}: ${v.nodes.length}× ${v.help} — ${v.nodes[0]?.target}`)).toEqual([]);
}
