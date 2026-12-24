import { expect, test } from "vitest";
import { cloudinary, sign } from "./images";

const sent: { url: string; form: FormData }[] = [];
const answer = (body: object, status = 200) => cloudinary({ cloud: "demo", key: "123", secret: "hush" }, (async (url: string, init: RequestInit) => {
  sent.push({ url, form: init.body as FormData });
  return Response.json(body, { status });
}) as typeof fetch);

test("requests are signed the way Cloudinary documents", () => {
  expect(sign({ timestamp: "1315060510", public_id: "sample_image", eager: "w_400,h_300,c_pad|w_260,h_200,c_crop" }, "abcd")).toBe("bfd09f95f331f558cbd1320e67aa8d488770583e");
});

test("pictures go only into our folder and the secret is never sent", async () => {
  const images = answer({ secure_url: "https://res.cloudinary.com/demo/image/upload/v1/IPO_Social_Network/p1.jpg", result: "ok" });
  expect(await images.save("p1", "/9j/")).toBe("https://res.cloudinary.com/demo/image/upload/v1/IPO_Social_Network/p1.jpg");
  await images.remove("p1");
  expect(sent.map((s) => [s.url.split("/").at(-1), s.form.get("public_id")])).toEqual([["upload", "IPO_Social_Network/p1"], ["destroy", "IPO_Social_Network/p1"]]);
  expect(sent.flatMap((s) => [...s.form.values()]).join()).not.toContain("hush");
});

test("a refusal is an error, and a picture that is already gone is not", async () => {
  await expect(answer({ error: {} }, 401).save("p1", "/9j/")).rejects.toThrow("401");
  await expect(answer({ result: "not found" }).remove("p1")).resolves.toBeUndefined();
});
