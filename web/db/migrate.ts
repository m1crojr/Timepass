// Run pending migrations against DATABASE_URL. Runs on every deploy (npm run vercel-build) before the build.
import { db } from "../lib/db/client";
if (!process.env.DATABASE_URL) {
  if (process.env.VERCEL) { console.error("DATABASE_URL is not set: refusing to deploy without a database."); process.exit(1); }
  console.log("No DATABASE_URL: skipping migrations (local database migrates itself on first use)."); process.exit(0);
}
db().then(() => { console.log("Migrations up to date."); process.exit(0); }, (e) => { console.error(e); process.exit(1); });
