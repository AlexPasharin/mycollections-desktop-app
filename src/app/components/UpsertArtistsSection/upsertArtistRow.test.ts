import {
  newArtistRow,
  sortArtistRowsForDisplay,
  type UpsertArtistRow,
} from "./upsertArtistRow";

const foundRow = (sortKey: string, isMainArtist: boolean): UpsertArtistRow => ({
  ...newArtistRow({ artistId: sortKey, isMainArtist }),
  lookup: { status: "found", name: sortKey, sortKey, altNames: [] },
});

describe("sortArtistRowsForDisplay", () => {
  it("puts main artists first, then sorts each group by sort key", () => {
    const rows = [
      foundRow("Zeta", false),
      foundRow("beta", true),
      foundRow("Alpha", false),
      foundRow("Delta", true),
    ];

    expect(
      sortArtistRowsForDisplay(rows).map(({ lookup }) =>
        lookup.status === "found" ? lookup.sortKey : null,
      ),
    ).toEqual(["beta", "Delta", "Alpha", "Zeta"]);
  });

  it("falls back to the artist ID for rows that aren't found", () => {
    const rows = [
      newArtistRow({ artistId: "b" }),
      foundRow("a", false),
      newArtistRow({ artistId: "c" }),
    ];

    expect(
      sortArtistRowsForDisplay(rows).map(({ artistId }) => artistId),
    ).toEqual(["a", "b", "c"]);
  });

  it("does not mutate the input", () => {
    const rows = [foundRow("b", false), foundRow("a", false)];

    sortArtistRowsForDisplay(rows);

    expect(rows.map(({ artistId }) => artistId)).toEqual(["b", "a"]);
  });
});
