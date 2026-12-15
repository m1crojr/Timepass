import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/site-footer";

export const metadata = { title: "Privacy" };
// DRAFT. Have it reviewed for your jurisdiction (GDPR/UK GDPR, CCPA) before launch.
export default function Privacy() {
  const n = BRAND.name;
  return (
    <>
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-12 text-sm leading-6 [&_h2]:mt-4 [&_h2]:text-lg">
        <h1 className="text-xl">Privacy</h1>
        <p className="text-text-muted">Last updated: draft, before launch.</p>
        <p>{n} keeps track of shared costs. This page says what we collect, why, and who helps us run it.</p>
        <h2>What we collect</h2>
        <ul className="list-disc pl-5">
          <li>Your email address and name, to sign you in and show you to people you share costs with.</li>
          <li>What you add: groups, expenses, amounts, comments, and the payment-app usernames you choose to share.</li>
          <li>Email addresses of people you invite, so we can send them the invite.</li>
          <li>Basic technical logs (time, page, errors) to keep the service working. No advertising trackers.</li>
        </ul>
        <h2>What we don't do</h2>
        <ul className="list-disc pl-5"><li>We don't sell your data or show ads.</li><li>We never ask for bank details or move money.</li></ul>
        <h2>Who helps us run it (processors)</h2>
        <ul className="list-disc pl-5">
          <li>Hosting: Vercel (web app).</li>
          <li>Database: Neon (Postgres), or the provider named here at launch.</li>
          <li>Email: Resend (sign-in and invite emails).</li>
          <li>Google, only if you choose "Continue with Google".</li>
        </ul>
        <h2>Your choices</h2>
        <p>Download all your expenses from Account at any time. Delete your account from Account: your name and email are removed immediately; shared expenses stay for the other people, shown as "Deleted user", so their balances stay correct.</p>
        <h2>Contact</h2>
        <p>{process.env.SUPPORT_EMAIL ?? "support@example.com"}</p>
      </main>
      <SiteFooter />
    </>
  );
}
