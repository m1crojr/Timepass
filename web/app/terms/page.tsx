import { BRAND } from "@/lib/brand";
import { SiteFooter } from "@/components/site-footer";

export const metadata = { title: "Terms" };
// DRAFT. Have a lawyer review before launch.
export default function Terms() {
  return (
    <>
      <main className="mx-auto flex max-w-2xl flex-col gap-4 px-6 py-12 text-sm leading-6 [&_h2]:mt-4 [&_h2]:text-lg">
        <h1 className="text-xl">Terms</h1>
        <p className="text-text-muted">Draft, before launch.</p>
        <p>{BRAND.name} is a tool for recording shared costs. It does not hold, send or receive money, and it is not a bank or payment service. Balances are worked out from what you and the people in your groups enter; check them before you pay anyone.</p>
        <h2>Your account</h2>
        <p>Keep access to your email account safe: sign-in links are sent there. Don't add expenses for people without their agreement.</p>
        <h2>Payment links</h2>
        <p>Links to PayPal, Venmo and other apps open those services, under their own terms. We're not part of those payments.</p>
        <h2>Changes and ending</h2>
        <p>You can delete your account at any time. If we ever shut the service down, we'll give at least 60 days' notice so you can download your data.</p>
      </main>
      <SiteFooter />
    </>
  );
}
