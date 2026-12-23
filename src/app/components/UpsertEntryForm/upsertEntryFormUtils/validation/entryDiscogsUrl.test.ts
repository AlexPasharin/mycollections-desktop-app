import { validateEntryDiscogsUrls } from "./entryDiscogsUrl";
import { formStateWith } from "./testUtils";

const validateUrls = (urls: string[]) =>
  validateEntryDiscogsUrls(
    formStateWith({
      discogsUrls: urls.map((url, index) => ({ id: `row-${index}`, url })),
    }),
  );

const rows = (urls: string[]) =>
  urls.map((url, index) => ({ id: `row-${index}`, url }));

const masterUrl = "https://www.discogs.com/master/123456-queen-title";
const releaseUrl = "https://www.discogs.com/release/789012-queen-title";

describe("validateEntryDiscogsUrls", () => {
  it("accepts no urls", () => {
    expect(validateUrls([]).validatedValue).toEqual([]);
  });

  it("rejects blank inputs, reporting each against its own input", () => {
    const result = validateUrls([masterUrl, "", "   "]);

    expect(result.validatedValue).toBeUndefined();
    expect(result.errors).toEqual([
      { message: "Discogs URL cannot be empty.", sources: ["row-1"] },
      { message: "Discogs URL cannot be empty.", sources: ["row-2"] },
    ]);
  });

  it("accepts master and release Discogs URLs", () => {
    expect(validateUrls([masterUrl, releaseUrl]).validatedValue).toEqual(
      rows([masterUrl, releaseUrl]),
    );
  });

  it("trims surrounding whitespace and reports a notification for that input", () => {
    const result = validateUrls([masterUrl, `  ${releaseUrl}  `]);

    expect(result.validatedValue).toEqual(rows([masterUrl, releaseUrl]));
    expect(result.notifications).toEqual([
      { message: "Note: value has been trimmed", sources: ["row-1"] },
    ]);
  });

  it("rejects invalid URLs, reporting each against its own input", () => {
    const invalidUrls = [
      "https://www.discogs.com/artist/123-name",
      "https://discogs.com/master/123-title",
      "https://www.discogs.com/master/abc-title",
      "https://www.discogs.com/master/123",
      "https://www.discogs.com/release/456",
      `${masterUrl},${releaseUrl}`,
      `${masterUrl},`,
      "not-a-url",
    ];

    for (const value of invalidUrls) {
      const result = validateUrls([masterUrl, value]);

      expect(result.validatedValue).toBeUndefined();
      expect(result.errors).toEqual([
        {
          message:
            "Discogs URL must be of the form https://www.discogs.com/(master or release)/<numerical id>-<arbitrary text>",
          sources: ["row-1"],
        },
      ]);
    }
  });

  it("rejects duplicate URLs", () => {
    const result = validateUrls([masterUrl, releaseUrl, ` ${masterUrl}`]);

    expect(result.errors).toEqual([
      {
        message: `Duplicate Discogs URL "${masterUrl}".`,
        sources: ["row-0", "row-2"],
      },
    ]);
  });
});
