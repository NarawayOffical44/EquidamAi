import { expect, test } from "vitest";
import { open, publicKeyFor, seal } from "./sealed-env";

const settings = { FINNO8_DATABASE_URL: "postgresql://u:hidden@host/db" };
const sealed = seal(settings, publicKeyFor("server secret"));

test("the server that owns the secret reads the settings back", () => {
  expect(open(sealed, "server secret")).toEqual(settings);
});

test("another secret cannot open them, and nothing readable is stored", () => {
  expect(() => open(sealed, "other secret")).toThrow();
  expect(JSON.stringify(sealed)).not.toContain("hidden");
});

test("a changed file is refused", () => {
  expect(() => open({ ...sealed, data: Buffer.from("tampered").toString("base64") }, "server secret")).toThrow();
});
