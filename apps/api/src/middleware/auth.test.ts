import { describe, expect, it } from "vitest";
import { extractBearerToken } from "./auth.js";

describe("Bearer authorization header parsing", () => {
  it("extracts a single bearer token", () => {
    expect(extractBearerToken("Bearer abc.def.ghi")).toBe("abc.def.ghi");
  });

  it("accepts case-insensitive scheme and surrounding whitespace", () => {
    expect(extractBearerToken("  bearer   opaque-token  ")).toBe("opaque-token");
  });

  it.each([undefined, "", "Basic opaque-token", "Bearer", "Bearer token extra", "Bearer   "])(
    "rejects malformed authorization header: %s",
    header => {
      expect(extractBearerToken(header)).toBeUndefined();
    }
  );
});
