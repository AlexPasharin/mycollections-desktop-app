import type { Insertable, Updateable } from "kysely";

import type { RelatedItemRelation } from "./common";

import type { DbSource } from "@/db/db-source";
import type { GeneralizedDateFromDb } from "@/types/date";
import type { MusicalEntry } from "@/types/db/database";
import type { TagListItem } from "@/types/tags";

export type CreateArtistWindowParams = {
  artistId: string;
  source: DbSource;
};

export type CreateEntryWindowParams = {
  entryId: string;
  source: DbSource;
  releaseId?: string;

  /** When set, opens entry in special-artist releases-only mode for this artist id. */
  specialArtist?: string;
};

export type OpenEntryWindow = (
  params: Omit<CreateEntryWindowParams, "releaseId">,
) => void;

export type EntrySearchResultArtist = {
  artistId: string;

  /** Entry-specific artist's alternative name when set, otherwise the artist's main name. */
  artistName: string;
  isEntriesMainArtist: boolean;
};

export type EntrySearchResult = {
  entryId: string;
  mainName: string;
  types: string[];
  altNames: string[];
  artists: EntrySearchResultArtist[];
};

/** Artist of an entry as returned by `getEntryById`. */
export type EntryByIdArtist = EntryArtistInfo & {
  /** Artist's name for sorting when set, otherwise the artist's main name. */
  artistSortKey: string;
};

export type EntryArtistInfo = {
  artistId: string;
  isEntriesMainArtist: boolean | null;

  /** Entry-specific artist's alternative name when set, otherwise the artist's main name. */
  artistName: string;
  entryArtistAltNameId: string | null; // id of artist's alt name DB record
};

export type EntryAltNameInfo = {
  nameId: string;
  name: string;
};

export type EntryTypeInfo = {
  entryTypeId: string;
  name: string;
};

export type RelatedEntryItem = {
  entryId: string;
  mainName: string;
  childEntryOrderNumber: number;
  artists: EntryArtistInfo[];
};

export type EntryByIdResult = {
  entryId: string;
  mainName: string;
  originalReleaseDate: GeneralizedDateFromDb;
  comment: string | null;
  discogsUrl: string | null;
  partOfQueenCollection: boolean;
  relationToQueen: string | null;
  artists: EntryByIdArtist[];
  types: EntryTypeInfo[];
  altNames: EntryAltNameInfo[];
  tags: TagListItem[];
  parentEntries: RelatedEntryItem[];
  childEntries: RelatedEntryItem[];
};

export type GetEntryById = (
  entryId: string,
  dbSource: DbSource,
) => Promise<EntryByIdResult | undefined>;

export type SearchEntriesParams = {
  /** When set, only this artist's entries are searched; otherwise all entries are. */
  artistId?: string;
  query: string;
  limit: number;

  /** Opaque cursor from the previous page's `nextCursor`. */
  cursor?: string | null;
};

export type SearchEntriesResult = {
  items: EntrySearchResult[];

  /**
   * When non-null, the first row of the next page (opaque). Pass as `cursor` on the next
   * request (same artistId, query, limit). Null means nothing left to load after `items`.
   */
  nextCursor: string | null;
};

export type SearchEntries = (
  params: SearchEntriesParams,
  dbSource: DbSource,
) => Promise<SearchEntriesResult>;

export type ArtistEntriesTypeGroup = {
  /** Null for the group collecting entries that have no type. */
  typeId: string | null;
  typeName: string;
  entriesCount: number;
};

/** Groups ordered by name; the group of entries without a type (if any) comes last. */
export type FetchArtistEntriesGroupedByType = (
  artistId: string,
  dbSource: DbSource,
) => Promise<ArtistEntriesTypeGroup[]>;

export type ArtistEntry = {
  entryId: string;
  mainName: string;
  originalReleaseDate: GeneralizedDateFromDb;

  /**
   * True when the artist is related to this entry only via release special artists
   * (not listed on the entry itself). Opening should use the specialArtist query param.
   */
  viaSpecialArtistOnly: boolean;
};

export type FetchArtistEntriesOfTypeParams = {
  artistId: string;

  /** Null selects the entries that have no type. */
  typeId: string | null;
  offset?: number | null;

  /** Omit to fetch all entries from `offset` on. */
  limit?: number | null | undefined;
};

/** Entries of one group, earliest release first (undated last). */
export type FetchArtistEntriesOfType = (
  params: FetchArtistEntriesOfTypeParams,
  dbSource: DbSource,
) => Promise<ArtistEntry[]>;

export type MusicalEntryAltNameInput = { nameId?: string; name: string };

export type MusicalEntryArtistInput = {
  artistId: string;
  entryArtistAltNameId: string | null;
  isEntriesMainArtist: boolean;
};

export type MusicalEntryRelatedEntryInput = {
  relatedEntryId: string;
  relation: RelatedItemRelation;
  childEntryOrderNumber: number;
};

interface UpsertMusicalEntryBase {
  artists: MusicalEntryArtistInput[];
  tagIds: string[];
  typeIds: string[];
  altNames: MusicalEntryAltNameInput[];
  relatedEntries: MusicalEntryRelatedEntryInput[];
}

export type UpdateMusicalEntryInput = {
  entryId: string;
  entry: Omit<Updateable<MusicalEntry>, "entryId">;
} & UpsertMusicalEntryBase;

export type UpdateMusicalEntry = (
  input: UpdateMusicalEntryInput,
  dbSource: DbSource,
) => Promise<{ entry: EntryByIdResult; notifications: string[] }>;

export type CreateMusicalEntryInput = {
  entry: Insertable<MusicalEntry>;
} & UpsertMusicalEntryBase;

export type CreateMusicalEntry = (
  input: CreateMusicalEntryInput,
  dbSource: DbSource,
) => Promise<{ entry: EntryByIdResult; notifications: string[] }>;
