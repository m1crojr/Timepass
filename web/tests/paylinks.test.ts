import { describe, it, expect } from "vitest";
import { cleanHandle, payUrls } from "../lib/paylinks";
describe("pay links", () => {
  it.each([["@maya", "maya"], ["$maya_o", "maya_o"], ["https://paypal.me/maya.o", "maya.o"], ["https://venmo.com/u/Maya-O", "Maya-O"], ["", ""]])("cleans %s", (i, o) => expect(cleanHandle(i)).toBe(o));
  it.each(["javascript:alert(1)", "maya o", "a/../../evil", "https://evil.example/x", "x".repeat(41)])("rejects %s", (i) => expect(cleanHandle(i)).toBeNull());
  it("builds provider links with the amount where supported", () => {
    const u = payUrls({ paypal: "maya", venmo: "maya" }, 1234, "EUR");
    expect(u).toEqual([{ provider: "paypal", label: "PayPal", url: "https://paypal.me/maya/12.34EUR" }, { provider: "venmo", label: "Venmo", url: "https://venmo.com/u/maya" }]);
  });
});
