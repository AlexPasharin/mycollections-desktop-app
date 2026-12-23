import type { ArtistAltNameInfo } from "@/types/artists";
import { withNewId } from "@/utils/id";

/** Result of looking up the row's artist by its ID. Not submitted anywhere. */
export type ArtistLookup =
  | { status: "idle" }
  | { status: "loading" }
  | {
      status: "found";
      name: string;

      /** Artist's name for sorting when set, otherwise the artist's main name. */
      sortKey: string;
      altNames: ArtistAltNameInfo[];
    }
  | { status: "notFound" }
  | { status: "error" };

export type UpsertArtistRow = {
  id: string;
  artistId: string;
  entryArtistAltNameId: string;
  isMainArtist: boolean;
  lookup: ArtistLookup;
};

export type NewArtistRowFields = Partial<
  Omit<UpsertArtistRow, "id" | "lookup">
>;

export const IDLE_ARTIST_LOOKUP: ArtistLookup = { status: "idle" };

export const newArtistRow = ({
  artistId = "",
  entryArtistAltNameId = "",
  isMainArtist = false,
}: NewArtistRowFields = {}): UpsertArtistRow =>
  withNewId({
    artistId,
    entryArtistAltNameId,
    isMainArtist,
    lookup: IDLE_ARTIST_LOOKUP,
  });

export const defaultArtistRow = (): UpsertArtistRow => newArtistRow();

/** True while any row is still waiting for its artist lookup to finish. */
export const hasPendingArtistLookup = (rows: UpsertArtistRow[]): boolean =>
  rows.some(({ lookup }) => lookup.status === "loading");

/** Human-readable description of the row's artist, falling back to IDs. */
export const describeArtistRow = ({
  artistId,
  entryArtistAltNameId,
  lookup,
}: UpsertArtistRow): { artist: string; altName: string | null } => {
  const altNameId = entryArtistAltNameId.trim();

  if (lookup.status !== "found") {
    return { artist: artistId.trim(), altName: altNameId || null };
  }

  const altName = lookup.altNames.find(({ nameId }) => nameId === altNameId);

  return {
    artist: lookup.name,
    altName: altNameId === "" ? null : (altName?.name ?? altNameId),
  };
};

type ArtistSortable = { isMainArtist: boolean; sortKey: string };

/** Orders main artists first, then by sorting name (falling back to name). */
export const compareArtistsForDisplay = (
  a: ArtistSortable,
  b: ArtistSortable,
): number => {
  if (a.isMainArtist !== b.isMainArtist) {
    return a.isMainArtist ? -1 : 1;
  }

  return a.sortKey.localeCompare(b.sortKey, undefined, {
    sensitivity: "base",
  });
};

/** Returns the rows ordered for display; rows that aren't found sort by ID. */
export const sortArtistRowsForDisplay = (
  rows: UpsertArtistRow[],
): UpsertArtistRow[] => {
  const toSortable = (row: UpsertArtistRow): ArtistSortable => ({
    isMainArtist: row.isMainArtist,
    sortKey: row.lookup.status === "found" ? row.lookup.sortKey : row.artistId,
  });

  return [...rows].sort((a, b) =>
    compareArtistsForDisplay(toSortable(a), toSortable(b)),
  );
};
