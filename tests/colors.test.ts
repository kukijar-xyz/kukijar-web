import { expect, it } from "vitest";
import { authorColor } from "../app/components/ui/colors";

it("renders the named colors returned by the Go API", () => {
    expect(authorColor("teal")).toBe("#0e8a7e");
    expect(authorColor("orange")).toBe("#e0662d");
    expect(authorColor("#123abc")).toBe("#123abc");
    expect(authorColor("url(https://invalid.test)")).toBe("#6d5bd0");
});
