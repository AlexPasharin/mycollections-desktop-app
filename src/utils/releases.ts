import type { EntryByIdResult } from "@/types/entries";
import type { ReleaseByIdResult } from "@/types/releases";

type ReleaseArtist = {
  artistId: string;
  entryArtistAltNameId: string | null;
  artistName: string;
  isMainArtist: boolean | null | undefined;
  artistSortKey: string;
};

export const releaseArtists = (
  release: ReleaseByIdResult,
  entry: EntryByIdResult,
) => {
  const entryArtists = entry.artists;
  const releaseSpecialArtists = release.specialArtists;

  const specialArtistsIncludedMap = new Map(
    releaseSpecialArtists
      .filter((a) => !a.artistNotIncluded)
      .map((a) => [a.artistId, a]),
  );

  const specialArtistsNotIncludedMap = new Map(
    releaseSpecialArtists
      .filter((a) => a.artistNotIncluded)
      .map((a) => [a.artistId, a]),
  );

  const artists: ReleaseArtist[] = [];

  entryArtists.forEach((a) => {
    const { artistId } = a;

    if (!specialArtistsNotIncludedMap.has(artistId)) {
      const asSpecialArtist = specialArtistsIncludedMap.get(artistId);
      specialArtistsIncludedMap.delete(artistId);

      artists.push({
        artistId,
        entryArtistAltNameId:
          asSpecialArtist?.entryArtistAltNameId ?? a.entryArtistAltNameId,
        artistName: asSpecialArtist?.artistName ?? a.artistName,
        isMainArtist:
          asSpecialArtist?.isReleasesMainArtist ?? a.isEntriesMainArtist,
        artistSortKey: asSpecialArtist?.artistSortKey ?? a.artistSortKey,
      });
    }
  });

  for (const [artistId, artist] of specialArtistsIncludedMap) {
    const {
      entryArtistAltNameId,
      artistName,
      isReleasesMainArtist,
      artistSortKey,
    } = artist;

    artists.push({
      artistId,
      entryArtistAltNameId,
      artistName,
      isMainArtist: isReleasesMainArtist,
      artistSortKey,
    });
  }

  return artists;
};
