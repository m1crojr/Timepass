import { test, expect, signIn, createGroup, addExpense, axe, uniq } from "./fixtures";

test.describe("F07 sign up and onboarding", () => {
  test("F07-H1 new user signs in by link and sees the empty dashboard", async ({ page }) => {
    await signIn(page, uniq("new"), "Nia Newbie");
    await expect(page.getByRole("heading", { name: "You're all square" })).toBeVisible();
    await axe(page);
  });
  test("F07-N1 a used sign-in link doesn't work twice", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill(uniq("twice"));
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    const href = await page.getByRole("link", { name: "Open sign-in link" }).getAttribute("href");
    await page.goto(href!); await page.getByRole("button", { name: "Sign in" }).click(); await page.waitForURL(/dashboard/);
    await page.context().clearCookies();
    await page.goto(href!); await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("expired or was already used");
  });
  test("F07-E1 invalid email shows an error", async ({ page }) => {
    await page.goto("/login");
    await page.getByLabel("Email").fill("not-an-email");
    await page.getByRole("button", { name: "Email me a sign-in link" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("doesn't look like an email");
  });
  test("F07-E2 signed-out user is sent to login", async ({ page }) => {
    await page.goto("/dashboard");
    await expect(page).toHaveURL(/\/login/);
    await axe(page);
  });
});

test.describe("F04 groups", () => {
  test("F04-H1 create a group with invites; invitees appear as members", async ({ page }) => {
    await signIn(page, uniq("owner"));
    const url = await createGroup(page, "Beach house", [uniq("a"), uniq("b")]);
    await expect(page.getByRole("heading", { name: "Beach house" })).toBeVisible();
    await expect(page.getByText("3 people")).toBeVisible();
    await axe(page);
    await page.goto(url + "/settings");
    await expect(page.getByText("· invited")).toHaveCount(2);
    await axe(page);
  });
  test("F04-E1 empty group name is rejected", async ({ page }) => {
    await signIn(page, uniq("owner"));
    await page.goto("/groups/new");
    await page.getByRole("button", { name: "Create group" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("Give the group a name");
  });
  test("F04-E2 long names and emoji display without breaking layout", async ({ page }) => {
    await signIn(page, uniq("owner"));
    const long = "Señora Müller's 🏖️ extremely long holiday group name for testing";
    await createGroup(page, long);
    await expect(page.getByRole("heading", { name: long })).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
  });
  test("F04-E3 invalid invite email is rejected and nothing is created", async ({ page }) => {
    await signIn(page, uniq("owner"));
    await page.goto("/groups/new");
    await page.getByLabel("Group name").fill("Bad invites");
    await page.getByLabel("Invite people").fill("good@example.com, nope");
    await page.getByRole("button", { name: "Create group" }).click();
    await expect(page.getByRole("alert").filter({ hasText: /\S/ })).toContainText("doesn't look like an email");
    await page.goto("/groups");
    await expect(page.getByText("Bad invites")).toHaveCount(0);
  });
});

test.describe("F01 add a shared expense", () => {
  test("F01-H1 equal split shows correct balances to the cent", async ({ page }) => {
    await signIn(page, uniq("payer"));
    const url = await createGroup(page, "Flat", [uniq("x"), uniq("y")]);
    await addExpense(page, url, "Groceries", "100");
    // $100 / 3: one person carries the extra cent, by a stable member order. Totals must match exactly.
    await expect(page.getByText(/^owes \$/)).toHaveCount(2);
    const owes = await page.getByText(/^owes \$/).allInnerTexts();
    const back = await page.getByText(/^gets back \$/).allInnerTexts();
    const cents = (t: string) => Math.round(Number(t.replace(/[^0-9.]/g, "")) * 100);
    expect(owes).toHaveLength(2);
    expect(owes.map(cents).reduce((a, b) => a + b)).toBe(back.map(cents).reduce((a, b) => a + b));
    expect(owes.map(cents).sort()).toEqual(expect.arrayContaining([3333]));
    await axe(page);
  });
  test("F01-E1 exact split must add up before saving", async ({ page }) => {
    await signIn(page, uniq("payer"));
    const url = await createGroup(page, "Flat", [uniq("x")]);
    await page.goto(url); await page.getByRole("link", { name: "Add expense" }).last().click();
    await page.getByLabel("What was it for?").fill("Dinner");
    await page.getByLabel("Amount").fill("50");
    await page.getByRole("tab", { name: "Exact" }).click();
    const inputs = page.getByRole("tabpanel").getByRole("textbox");
    await inputs.nth(0).fill("20");
    await expect(page.getByText("$30.00 left to assign")).toBeVisible();
    await expect(page.getByRole("button", { name: "Save expense" })).toBeDisabled();
    await inputs.nth(1).fill("40");
    await expect(page.getByText("$10.00 too much")).toBeVisible();
    await inputs.nth(1).fill("30");
    await expect(page.getByRole("button", { name: "Save expense" })).toBeEnabled();
    await axe(page);
    await page.getByRole("button", { name: "Save expense" }).click();
    await page.waitForURL(url);
    await expect(page.getByText(/^owes \$(20|30)\.00$/)).toBeVisible();
  });
  test("F01-E2 percentages and shares", async ({ page }) => {
    await signIn(page, uniq("payer"));
    const url = await createGroup(page, "Flat", [uniq("x")]);
    await page.goto(url); await page.getByRole("link", { name: "Add expense" }).last().click();
    await page.getByLabel("What was it for?").fill("Taxi"); await page.getByLabel("Amount").fill("10");
    await page.getByRole("tab", { name: "%" }).click();
    const inputs = page.getByRole("tabpanel").getByRole("textbox");
    await inputs.nth(0).fill("70"); await inputs.nth(1).fill("20");
    await expect(page.getByText("10% left")).toBeVisible();
    await inputs.nth(1).fill("30");
    await page.getByRole("tab", { name: "Shares" }).click();
    await page.getByRole("tabpanel").getByRole("textbox").nth(0).fill("3"); await page.getByRole("tabpanel").getByRole("textbox").nth(1).fill("1");
    await page.getByRole("button", { name: "Save expense" }).click(); await page.waitForURL(url);
    await expect(page.getByText(/^owes \$(2|7)\.50$/)).toBeVisible();
  });
  test("F01-E3 double-clicking save creates one expense", async ({ page }) => {
    await signIn(page, uniq("payer"));
    const url = await createGroup(page, "Flat", [uniq("x")]);
    await page.goto(url); await page.getByRole("link", { name: "Add expense" }).last().click();
    await page.getByLabel("What was it for?").fill("Once"); await page.getByLabel("Amount").fill("8");
    await page.getByRole("button", { name: "Save expense" }).dblclick();
    await page.waitForURL(url);
    await expect(page.getByRole("link", { name: /Once/ })).toHaveCount(1);
  });
  test("F01-E4 bad amounts are refused", async ({ page }) => {
    await signIn(page, uniq("payer"));
    const url = await createGroup(page, "Flat", [uniq("x")]);
    await page.goto(url); await page.getByRole("link", { name: "Add expense" }).last().click();
    await page.getByLabel("What was it for?").fill("Bad"); await page.getByLabel("Amount").fill("12.345"); // ambiguous: must not become $12,345
    await expect(page.getByLabel("Amount")).toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("button", { name: "Save expense" })).toBeDisabled();
  });
  test("F01-K1 keyboard only: add an expense", async ({ page }) => {
    await signIn(page, uniq("kb"));
    const url = await createGroup(page, "Keys", [uniq("x")]);
    await page.goto(url.replace(/groups\/(.*)$/, "expenses/new?group=$1"));
    await page.getByLabel("What was it for?").focus();
    await page.keyboard.type("Typed");
    await page.keyboard.press("Tab"); await page.keyboard.press("Tab");
    await page.keyboard.type("12");
    // tab forward until the Save button has focus, then press Enter
    for (let i = 0; i < 40; i++) { await page.keyboard.press("Tab"); if (await page.evaluate(() => document.activeElement?.textContent?.includes("Save expense"))) break; }
    await page.keyboard.press("Enter");
    await page.waitForURL(url);
    await expect(page.getByRole("link", { name: /Typed/ })).toBeVisible();
  });
});

test.describe("F02/F03 balances and settle up", () => {
  test("F03-H1 record the suggested payment; balances go to zero", async ({ page }) => {
    await signIn(page, uniq("s"));
    const url = await createGroup(page, "Trip", [uniq("x")]);
    await addExpense(page, url, "Hotel", "200");
    await page.getByRole("link", { name: "Settle up" }).first().click();
    await expect(page.getByLabel("Amount")).toHaveValue("100.00");
    await axe(page);
    await page.getByRole("button", { name: "Record payment" }).click();
    await page.waitForURL(url);
    await expect(page.getByText("settled up")).toHaveCount(2);
  });
  test("F02-H1 dashboard totals reflect groups and friends", async ({ page }) => {
    await signIn(page, uniq("d"));
    const url = await createGroup(page, "G", [uniq("x")]);
    await addExpense(page, url, "Thing", "30");
    await page.goto("/dashboard");
    await expect(page.getByText("You are owed").locator("..")).toContainText("$15.00");
    await axe(page);
  });
});

test.describe("F05/F06 friends, edit, delete, restore", () => {
  test("F05-H1 non-group expense with a friend", async ({ page }) => {
    await signIn(page, uniq("f"));
    await page.goto("/friends");
    await page.getByLabel("Friend's email").fill(uniq("pal"));
    await page.getByRole("button", { name: "Add friend" }).click();
    await page.waitForURL(/\/friends\/[0-9a-f-]{36}$/);
    const friendUrl = page.url();
    await page.getByRole("link", { name: "Add expense" }).last().click();
    await page.getByLabel("What was it for?").fill("Coffee"); await page.getByLabel("Amount").fill("9");
    await page.getByRole("button", { name: "Save expense" }).click();
    await page.waitForURL(friendUrl);
    await expect(page.getByRole("link", { name: /Coffee/ })).toBeVisible();
    await axe(page);
  });
  test("F06-H1 edit, delete and restore an expense", async ({ page }) => {
    await signIn(page, uniq("e"));
    const url = await createGroup(page, "G", [uniq("x")]);
    await addExpense(page, url, "Original", "10");
    await page.getByRole("link", { name: /Original/ }).click();
    await axe(page);
    await page.getByRole("link", { name: "Edit" }).click();
    await page.getByLabel("What was it for?").fill("Renamed"); await page.getByLabel("Amount").fill("20");
    await page.getByRole("button", { name: "Save changes" }).click();
    await page.waitForURL(/\/expenses\/[0-9a-f-]{36}$/);
    await expect(page.getByRole("heading", { name: "Renamed" })).toBeVisible();
    await page.getByRole("button", { name: "Delete" }).click();
    await expect(page.getByText("This was deleted")).toBeVisible();
    await page.goto(url); await expect(page.getByRole("link", { name: /Renamed/ })).toHaveCount(0);
    await page.goto(url + "/deleted"); await page.getByRole("link", { name: /Renamed/ }).click();
    await page.getByRole("button", { name: "Restore" }).click();
    await page.goto(url); await expect(page.getByRole("link", { name: /Renamed/ })).toBeVisible();
  });
  test("F06-E1 comment on an expense", async ({ page }) => {
    await signIn(page, uniq("c"));
    const url = await createGroup(page, "G", [uniq("x")]);
    await addExpense(page, url, "Chat", "5");
    await page.getByRole("link", { name: /Chat/ }).click();
    await page.getByLabel("Add a comment").fill("Paid in cash 👍");
    await page.getByRole("button", { name: "Post" }).click();
    await expect(page.getByText("Paid in cash 👍")).toBeVisible();
  });
});

test.describe("Security: second user", () => {
  test("SEC-1 another user can't open my group or expense", async ({ page, browser }) => {
    await signIn(page, uniq("owner"));
    const url = await createGroup(page, "Private", [uniq("x")]);
    await addExpense(page, url, "Secret", "10");
    await page.getByRole("link", { name: /Secret/ }).click();
    const expUrl = page.url();
    const other = await browser.newPage();
    await signIn(other, uniq("intruder"));
    for (const u of [url, url + "/settings", expUrl, expUrl + "/edit"]) {
      await other.goto(u);
      await expect(other.getByRole("heading", { name: "Can't find that" })).toBeVisible();
      await expect(other.getByText("Secret")).toHaveCount(0);
    }
    await other.close();
  });
  test("SEC-2 logging out on every device ends the session", async ({ page }) => {
    await signIn(page, uniq("lo"));
    await page.goto("/account");
    await page.getByRole("button", { name: "Log out on every device" }).click();
    await page.waitForURL(/login/);
    await page.goto("/dashboard"); await expect(page).toHaveURL(/login/);
  });
});

test.describe("Other screens pass accessibility", () => {
  test("A11Y-1 landing, activity, friends, account, settings", async ({ page }) => {
    for (const p of ["/", "/privacy", "/terms"]) { await page.goto(p); await axe(page); }
    await signIn(page, uniq("a11y"));
    const url = await createGroup(page, "A", [uniq("x")]);
    await addExpense(page, url, "Thing", "10");
    for (const p of ["/activity", "/friends", "/groups", "/account", url + "/settings", "/expenses/new", "/settle"]) { await page.goto(p); await axe(page); }
  });
});

test.describe("Mobile @mobile", () => {
  test("M-1 core loop at phone width @mobile", async ({ page }) => {
    await signIn(page, uniq("m"));
    const url = await createGroup(page, "Phone", [uniq("x")]);
    await addExpense(page, url, "Snacks", "6");
    await expect(page.getByText("gets back $3.00")).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Main" }).last()).toBeVisible();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    expect(overflow).toBe(false);
    await axe(page);
  });
});

test.describe("Time zones", () => {
  test.use({ timezoneId: "America/Los_Angeles" });
  test("TZ-1 evening in Los Angeles defaults to today's local date, not tomorrow (UTC)", async ({ page }) => {
    await page.clock.setFixedTime(new Date("2026-12-15T20:30:00-08:00")); // already Dec 16 in UTC
    await signIn(page, uniq("tz"));
    const url = await createGroup(page, "TZ", [uniq("x")]);
    await page.goto(url.replace(/groups\/(.*)$/, "expenses/new?group=$1"));
    await expect(page.getByLabel("Date")).toHaveValue("2026-12-15");
  });
});

test.describe("Fixes from reviews", () => {
  test("FIX-1 pay links appear for the person you owe; export downloads CSV", async ({ page, browser }) => {
    // Owner adds a PayPal handle and an expense; the friend signs in and sees a PayPal button with the amount.
    const friendEmail = uniq("friend");
    await signIn(page, uniq("owner"), "Olga Owner");
    await page.goto("/account");
    await page.getByLabel("PayPal username").fill("@olga.test");
    await page.getByRole("button", { name: "Save payment apps" }).click();
    await expect(page.getByText("Saved.").last()).toBeVisible();
    await axe(page);
    const url = await createGroup(page, "Dinner club", [friendEmail]);
    await addExpense(page, url, "=SUM(A1) dinner", "40");
    const csv = await page.request.get(`/api/export?group=${url.split("/").pop()}`);
    expect(csv.headers()["content-type"]).toContain("text/csv");
    const body = await csv.text();
    expect(body).toContain("'=SUM(A1) dinner"); // formula neutralised
    expect(body).toContain("Olga Owner 40.00");
    const other = await browser.newPage();
    await signIn(other, friendEmail, "Fred");
    await other.goto(url); await other.getByRole("link", { name: "Settle up" }).first().click();
    const pay = other.getByRole("link", { name: /PayPal/ });
    await expect(pay).toHaveAttribute("href", "https://paypal.me/olga.test/20.00USD");
    expect((await other.request.get(`/api/export?group=${url.split("/").pop()}`)).status()).toBe(200);
    await other.close();
    const stranger = await browser.newPage();
    await signIn(stranger, uniq("stranger"));
    expect((await stranger.request.get(`/api/export?group=${url.split("/").pop()}`)).status()).toBe(404);
    await stranger.close();
  });
});
