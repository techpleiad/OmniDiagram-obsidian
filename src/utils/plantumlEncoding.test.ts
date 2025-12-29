import { describe, expect, it } from "vitest";
import { buildServerUrl, encodePlantUml, normalizeServerUrl } from "./plantumlEncoding";

describe("plantumlEncoding", () => {
  it("normalizes server URLs by removing trailing slashes", () => {
    expect(normalizeServerUrl("https://example.com/plantuml/")).toBe(
      "https://example.com/plantuml",
    );
  });

  it("encodes PlantUML content into the expected alphabet", () => {
    const encoded = encodePlantUml("@startuml\nAlice -> Bob: test\n@enduml");
    expect(encoded).toMatch(/^[0-9A-Za-z-_]+$/);
    expect(encoded.length % 4).toBe(0);
  });

  it("builds a server URL with format and encoded payload", () => {
    const url = buildServerUrl("https://example.com/plantuml/", "svg", "test");
    expect(url.startsWith("https://example.com/plantuml/svg/")).toBe(true);
  });
});
