import { describe, expect, it } from "vitest";
import { ProfileUpdateSchema } from "../db/repositories/profiles.js";

describe("profile update contract", () => {
  it("accepts display-name updates", () => {
    expect(ProfileUpdateSchema.parse({ displayName: "Leitora AVANTY" })).toEqual({
      displayName: "Leitora AVANTY",
    });
  });

  it("accepts HTTPS avatars and explicit avatar removal", () => {
    expect(
      ProfileUpdateSchema.parse({ avatarUrl: "https://cdn.example.com/avatar.webp" }).avatarUrl,
    ).toBe("https://cdn.example.com/avatar.webp");
    expect(ProfileUpdateSchema.parse({ avatarUrl: null })).toEqual({ avatarUrl: null });
  });

  it("rejects non-HTTPS avatar URLs", () => {
    expect(() =>
      ProfileUpdateSchema.parse({ avatarUrl: "http://cdn.example.com/avatar.png" }),
    ).toThrow();
    expect(() => ProfileUpdateSchema.parse({ avatarUrl: "javascript:alert(1)" })).toThrow();
  });

  it("rejects empty updates and unknown properties", () => {
    expect(() => ProfileUpdateSchema.parse({})).toThrow();
    expect(() => ProfileUpdateSchema.parse({ displayName: "Nome", role: "admin" })).toThrow();
  });

  it("trims and bounds display names", () => {
    expect(ProfileUpdateSchema.parse({ displayName: "  Ana  " })).toEqual({ displayName: "Ana" });
    expect(() => ProfileUpdateSchema.parse({ displayName: " " })).toThrow();
    expect(() => ProfileUpdateSchema.parse({ displayName: "x".repeat(81) })).toThrow();
  });
});
