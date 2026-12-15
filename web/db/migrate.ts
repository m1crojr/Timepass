// Run pending migrations against DATABASE_URL (or the local dev database). Used in deploys.
import { db } from "../lib/db/client";
db().then(() => { console.log("Migrations up to date."); process.exit(0); }, (e) => { console.error(e); process.exit(1); });
