import { ArtistType } from "@/types/db/database";

export const formatArtistTypeLabel = (type: ArtistType): string =>
  type
    .split("_")
    .map((word) => word.charAt(0) + word.slice(1).toLowerCase())
    .join(" ");

export const formatEntryArtistsLabel = (
  artists: {
    isEntriesMainArtist: boolean | null;
    artistName: string;
  }[],
): string => {
  let mainArtists = artists.filter((artist) => artist.isEntriesMainArtist);

  if (!mainArtists.length) {
    mainArtists = artists;
  }

  if (mainArtists.length > 0) {
    return mainArtists.map((artist) => artist.artistName).join(", ");
  }

  return "(Unknown artist)";
};

type ArtistSortable = {
  isMainArtist?: boolean | null | undefined;
  sortKey: string;
};

/** Orders main artists first, then by sorting name */

export const compareArtistsForDisplay = (
  a: ArtistSortable,
  b: ArtistSortable,
): number => {
  if ((a.isMainArtist ?? false) !== (b.isMainArtist ?? false)) {
    return a.isMainArtist ? -1 : 1;
  }

  return a.sortKey.localeCompare(b.sortKey, undefined, {
    sensitivity: "base",
  });
};
