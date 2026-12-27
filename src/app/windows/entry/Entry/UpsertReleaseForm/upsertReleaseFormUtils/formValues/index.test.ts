import type { UpsertReleaseFormEntry } from "./entry";
import { initialUpsertReleaseFormStateValue } from "./formState";

import { toReleaseCountriesJson } from "../toUpsertMusicalReleaseInput";

import type { ReleaseByIdResult } from "@/types/releases";
import { formatJson } from "@/utils/common";

const entry: UpsertReleaseFormEntry = {
  entryId: "entry-1",
  mainName: "Album",
  originalReleaseDate: { year: 1980, month: 1, day: 15 },
  comment: null,
  discogsUrls: [],
  partOfQueenCollection: false,
  relationToQueen: null,
  artists: [],
  types: [],
  altNames: [{ nameId: "alt-1", name: "Alt Album" }],
  tags: [],
  parentEntries: [],
  childEntries: [],
};

const allFormats = [{ formatId: "fmt-vinyl", shortName: "Vinyl" }];
const allCountries = [
  { codeName: "UK", name: "United Kingdom" },
  { codeName: "DE", name: "Germany" },
];

const release: ReleaseByIdResult = {
  releaseId: "release-1",
  releaseVersion: "UK first press",
  releaseDate: { year: 1981, month: 3, day: 1 },
  discogsUrl: "https://www.discogs.com/release/1-test",
  alternativeName: { nameId: "alt-1", name: "Alt Album" },
  formats: [
    {
      id: "format-row-1",
      formatId: "fmt-vinyl",
      shortName: "Vinyl",
      amount: 2,
      pictureSleeve: false,
      jukeboxHole: true,
      speed: null,
    },
  ],
  tags: [{ tagId: "tag-promo", tag: "Promo" }],
  countries: {
    "made in": "UK",
    "printed in": "DE",
  },
  catalogueNumbers: {
    value: {
      label: "EMI",
      cat_number: "EMC 1234",
    },
    type: "simple",
  },
  matrixRunout: { SideA: "ABC-1", SideB: "ABC-2" },
  comment: "Nice copy",
  conditionProblems: "Minor ring wear",
  partOfQueenCollection: true,
  relationToQueen: "Related single",
  entryId: "entry-1",
  specialArtists: [
    {
      artistId: "artist-special-1",
      entryArtistAltNameId: "alt-artist-1",
      isReleasesMainArtist: true,
      artistName: "Special Artist",
      artistSortKey: "Special Artist",
      artistNotIncluded: false,
    },
  ],
  parentReleases: [
    {
      releaseId: "parent-release-1",
      releaseVersion: "Original LP",
      entryId: "entry-2",
      entryMainName: "Parent album",
      artists: [],
      childReleaseOrderNumber: 1,
    },
  ],
  childReleases: [
    {
      releaseId: "child-release-1",
      releaseVersion: "Single",
      entryId: "entry-3",
      entryMainName: "Child single",
      artists: [],
      childReleaseOrderNumber: 1,
    },
  ],
};

describe("initialUpsertReleaseFormStateValue", () => {
  it("maps release fields into a validated update-release draft when release is given", () => {
    const draft = initialUpsertReleaseFormStateValue({
      entry,
      allFormats,
      allCountries,
      releaseBlueprint: release,
      mode: "update",
    });

    expect(draft.releaseVersion.value).toBe("UK first press");
    expect(draft.name.value).toEqual({
      nameId: "alt-1",
      name: "Alt Album",
    });
    expect(draft.releaseDate.value).toEqual({
      year: "1981",
      month: "3",
      day: "1",
    });
    expect(draft.formats.value).toEqual([
      expect.objectContaining({
        formatId: "fmt-vinyl",
        amount: "2",
        pictureSleeve: false,
        jukeboxHole: true,
      }),
    ]);
    expect(draft.selectedTags.value).toEqual(new Set(["tag-promo"]));
    expect(toReleaseCountriesJson(draft.countries.value)).toEqual({
      "made in": "UK",
      "printed in": "DE",
    });
    expect(draft.matrixRunout.value).toEqual({
      value: formatJson(release.matrixRunout),
      treatAsText: false,
    });
    expect(draft.releaseArtists.value).toEqual([
      expect.objectContaining({
        artistId: "artist-special-1",
        entryArtistAltNameId: "alt-artist-1",
        isMainArtist: true,
      }),
    ]);
    expect(draft.relatedReleases.value).toEqual([
      expect.objectContaining({
        releaseId: "parent-release-1",
        relation: "parent",
      }),
      expect.objectContaining({
        releaseId: "child-release-1",
        relation: "child",
      }),
    ]);
    expect(draft.catalogueNumbers.value).toEqual({
      activeTab: "rows",
      rows: [
        expect.objectContaining({
          shape: "flat",
          labelInputValues: [expect.objectContaining({ name: "EMI" })],
          catalogueNumberInputValues: [
            expect.objectContaining({ value: "EMC 1234" }),
          ],
        }),
      ],
    });
  });

  it("clamps blueprint release date to the entry original when the blueprint is earlier", () => {
    const draft = initialUpsertReleaseFormStateValue({
      entry,
      allFormats,
      allCountries,
      releaseBlueprint: {
        ...release,
        releaseDate: { year: 1979, month: 12, day: 1 },
      },
      mode: "update",
    });

    expect(draft.releaseDate.value).toEqual({
      year: "1980",
      month: "1",
      day: "15",
    });
  });

  it("locks catalogue numbers to JSON input in update mode for format-keys shape", () => {
    const draft = initialUpsertReleaseFormStateValue({
      entry,
      allFormats,
      allCountries,
      releaseBlueprint: {
        ...release,
        catalogueNumbers: {
          value: {
            CD1: { cat_number: "111" },
            CD2: { cat_number: "222" },
          },
          type: "complex",
        },
      },
      mode: "update",
    });

    expect(draft.catalogueNumbers.value).toEqual({
      activeTab: "json",
      value: formatJson({
        CD1: { cat_number: "111" },
        CD2: { cat_number: "222" },
      }),
    });
  });

  it("locks catalogue numbers to JSON input in update mode for CD/slipcase shape", () => {
    const draft = initialUpsertReleaseFormStateValue({
      entry,
      allFormats,
      allCountries,
      releaseBlueprint: {
        ...release,
        catalogueNumbers: {
          value: {
            label: "EMI",
            cat_numbers: {
              CD: "EMCD 1",
              slipcase: "EMSL 1",
            },
          },
          type: "complex",
        },
      },
      mode: "update",
    });

    expect(draft.catalogueNumbers.value).toEqual({
      activeTab: "json",
      value: formatJson({
        label: "EMI",
        cat_numbers: {
          CD: "EMCD 1",
          slipcase: "EMSL 1",
        },
      }),
    });
  });

  it("allows row UI toggle in create mode for format-keys blueprint", () => {
    const draft = initialUpsertReleaseFormStateValue({
      entry,
      allFormats,
      allCountries,
      releaseBlueprint: {
        ...release,
        catalogueNumbers: {
          value: {
            CD1: { cat_number: "111" },
          },
          type: "complex",
        },
      },
      mode: "create",
    });

    expect(draft.catalogueNumbers.value).toEqual({
      activeTab: "json",
      value: formatJson({
        CD1: { cat_number: "111" },
      }),
    });
  });
});
