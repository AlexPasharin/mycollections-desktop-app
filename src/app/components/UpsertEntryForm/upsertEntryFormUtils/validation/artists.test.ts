import { validateArtists } from "./artists";
import { formStateWith } from "./testUtils";

import type { UpsertArtistRow } from "@/app/components/UpsertArtistsSection/upsertArtistRow";

const artistRow = (
  id: string,
  artistId: string,
  entryArtistAltNameId = "",
  isMainArtist = false,
): UpsertArtistRow => ({
  id,
  artistId,
  entryArtistAltNameId,
  isMainArtist,
  lookup: { status: "idle" },
});

const validateRows = (rows: UpsertArtistRow[]) =>
  validateArtists(formStateWith({ artists: rows }));

const artistId = "11111111-1111-4111-8111-111111111111";
const otherArtistId = "22222222-2222-4222-8222-222222222222";
const altNameId = "33333333-3333-4333-8333-333333333333";
const otherAltNameId = "44444444-4444-4444-8444-444444444444";

describe("validateArtists", () => {
  it("accepts valid artist rows", () => {
    const result = validateRows([
      artistRow("row-1", artistId, altNameId, true),
      artistRow("row-2", otherArtistId),
    ]);

    expect(result.validatedValue).toEqual([
      artistRow("row-1", artistId, altNameId, true),
      artistRow("row-2", otherArtistId),
    ]);
    expect(result.notifications).toEqual([]);
  });

  it("accepts an empty list", () => {
    const result = validateRows([]);

    expect(result.validatedValue).toEqual([]);
    expect(result.notifications).toEqual([]);
  });

  it("trims artist and alternative name ids in the validated value", () => {
    const result = validateRows([
      artistRow("row-1", `  ${artistId}  `, `  ${altNameId}  `, true),
    ]);

    expect(result.validatedValue).toEqual([
      artistRow("row-1", artistId, altNameId, true),
    ]);
    expect(result.notifications).toEqual([
      {
        message: `Note: artist ID "${artistId}" has been trimmed`,
        sources: ["row-1", "artistId"],
      },
      {
        message: `Note: alternative artist name ID "${altNameId}" has been trimmed`,
        sources: ["row-1", "entryArtistAltNameId"],
      },
    ]);
  });

  it("reports invalid artist ids per row", () => {
    const result = validateRows([
      artistRow("row-1", "not-a-uuid"),
      artistRow("row-2", artistId),
    ]);

    expect(result.errors).toEqual([
      {
        message: "Artist ID must be a valid UUID.",
        sources: ["row-1", "artistId"],
      },
    ]);
  });

  it("requires alternative artist name ids to be valid UUIDs when provided", () => {
    const result = validateRows([
      artistRow("row-1", artistId, "not-a-uuid"),
      artistRow("row-2", otherArtistId, altNameId),
    ]);

    expect(result.errors).toEqual([
      {
        message: "Alternative artist name ID must be a valid UUID.",
        sources: ["row-1", "entryArtistAltNameId"],
      },
    ]);
  });

  it("rejects duplicate artist ids regardless of alternative name id", () => {
    const result = validateRows([
      artistRow("row-1", artistId, altNameId),
      artistRow("row-2", artistId, otherAltNameId),
    ]);

    expect(result.errors).toEqual([
      {
        message: `Duplicate artist ID "${artistId}".`,
        sources: ["row-1", "row-2", "artistId"],
      },
    ]);
  });

  it("rejects duplicate artist ids when alternative name id is empty", () => {
    const result = validateRows([
      artistRow("row-1", artistId),
      artistRow("row-2", artistId),
    ]);

    expect(result.errors).toEqual([
      {
        message: `Duplicate artist ID "${artistId}".`,
        sources: ["row-1", "row-2", "artistId"],
      },
    ]);
  });

  describe("artist lookup", () => {
    const withLookup = (
      lookup: UpsertArtistRow["lookup"],
      altNameIdValue = "",
    ): UpsertArtistRow => ({
      ...artistRow("row-1", artistId, altNameIdValue),
      lookup,
    });

    it("reports an artist that was not found", () => {
      const result = validateRows([withLookup({ status: "notFound" })]);

      expect(result.validatedValue).toBeUndefined();
      expect(result.errors).toEqual([
        { message: "Artist not found.", sources: ["row-1", "artistId"] },
      ]);
    });

    it("reports a failed lookup", () => {
      const result = validateRows([withLookup({ status: "error" })]);

      expect(result.validatedValue).toBeUndefined();
    });

    it("does not report a lookup in progress", () => {
      const result = validateRows([withLookup({ status: "loading" })]);

      expect(result.validatedValue).toHaveLength(1);
    });

    it("rejects an alt name that is not one of the artist's alt names", () => {
      const result = validateRows([
        withLookup(
          {
            status: "found",
            name: "Artist",
            sortKey: "Artist",
            altNames: [{ nameId: otherAltNameId, name: "Other" }],
          },
          altNameId,
        ),
      ]);

      expect(result.errors).toEqual([
        {
          message: "Alternative name does not belong to this artist.",
          sources: ["row-1", "entryArtistAltNameId"],
        },
      ]);
    });

    it("accepts a found artist with one of its alt names", () => {
      const result = validateRows([
        withLookup(
          {
            status: "found",
            name: "Artist",
            sortKey: "Artist",
            altNames: [{ nameId: altNameId, name: "Alt" }],
          },
          altNameId,
        ),
      ]);

      expect(result.validatedValue).toHaveLength(1);
    });
  });
});
