import { describe, expect, it } from "vitest";
import { hashPassword, needsRehash, verifyPassword } from "./password-hasher";

describe("password-hasher", () => {
  it("verifica la contraseña correcta y rechaza las demás", async () => {
    const hash = await hashPassword("Clave-correcta-1");
    expect(await verifyPassword("Clave-correcta-1", hash)).toBe(true);
    expect(await verifyPassword("clave-correcta-1", hash)).toBe(false);
    expect(await verifyPassword("", hash)).toBe(false);
  });

  it("usa una sal distinta cada vez y nunca guarda la contraseña en claro", async () => {
    const [a, b] = await Promise.all([hashPassword("misma"), hashPassword("misma")]);
    expect(a).not.toBe(b);
    expect(a).not.toContain("misma");
    expect(a.startsWith("scrypt$")).toBe(true);
  });

  it("rechaza hashes mal formados sin lanzar error", async () => {
    expect(await verifyPassword("x", "no-es-un-hash")).toBe(false);
    expect(await verifyPassword("x", "bcrypt$1$2$3$4$5")).toBe(false);
  });

  it("detecta hashes con parámetros más débiles", async () => {
    expect(needsRehash(await hashPassword("x"))).toBe(false);
    expect(needsRehash("scrypt$16384$8$1$c2Fs$aGFzaA==")).toBe(true);
  });
});
