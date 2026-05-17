import { describe, expect, it } from "vitest";
import { asList } from "./asList";

describe("asList", () => {
  it("returns arrays unchanged", () => {
    expect(asList([1, 2])).toEqual([1, 2]);
    expect(asList<string>([])).toEqual([]);
  });

  it("unwraps DRF paginated { results }", () => {
    expect(asList({ count: 2, results: [{ a: 1 }, { a: 2 }] })).toEqual([{ a: 1 }, { a: 2 }]);
  });

  it("returns [] for invalid shapes", () => {
    expect(asList(null)).toEqual([]);
    expect(asList({})).toEqual([]);
    expect(asList({ results: "nope" })).toEqual([]);
  });
});
