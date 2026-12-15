// Demo data, all fictional. Run: npm run db:seed (only into an empty dev database).
import { db } from "../lib/db/client";
import * as d from "../lib/data";

export async function seedDemo() {
  const maya = await d.signIn("maya@example.com", "Maya Okafor");
  const leo = await d.signIn("leo@example.com", "Leo Brandt");
  const priya = await d.signIn("priya@example.com", "Priya Nair");
  const flat = await d.createGroup(maya.id, { name: "Elm Street flat", type: "home", emails: [leo.email, priya.email] });
  const trip = await d.createGroup(leo.id, { name: "Lisbon weekend", type: "trip", emails: [maya.email, "sam@example.com"] });
  const sam = trip.memberIds.find((x) => ![leo.id, maya.id].includes(x))!;
  const eq = (people: string[]) => ({ mode: "equal" as const, people });
  const add = (by: string, groupId: string | null, description: string, cents: number, people: string[], date: string, category: string) =>
    d.saveExpense(by, { groupId, description, costCents: cents, currency: "USD", date, category, payers: { [by]: cents }, split: eq(people) });
  await add(maya.id, flat.id, "November rent", 240000, [maya.id, leo.id, priya.id], "2026-11-01", "rent");
  await add(leo.id, flat.id, "Internet", 6000, [maya.id, leo.id, priya.id], "2026-11-05", "utilities");
  await add(priya.id, flat.id, "Groceries", 8743, [maya.id, leo.id, priya.id], "2026-12-02", "groceries");
  await add(leo.id, trip.id, "Apartment", 36000, [leo.id, maya.id, sam], "2026-11-21", "travel");
  await add(maya.id, trip.id, "Dinner at the harbour", 11250, [leo.id, maya.id, sam], "2026-11-22", "food");
  await add(priya.id, null, "Concert tickets", 9000, [maya.id, priya.id], "2026-12-08", "entertainment");
}

if (process.argv[1]?.endsWith("seed.ts")) {
  (async () => {
    const [r] = await (await db()).query("select count(*)::int n from users");
    if (r.n > 0) { console.log("Database isn't empty; not seeding."); return; }
    await seedDemo(); console.log("Seeded demo data. Sign in as maya@example.com, leo@example.com or priya@example.com.");
  })().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
}
