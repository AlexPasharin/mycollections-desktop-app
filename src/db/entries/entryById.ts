import { sql, type Kysely } from "kysely";

import { fetchRelatedEntries } from "./relatedEntries";
import { selectFromExtendedMusicalEntryRows } from "./utils";

import { dbClient } from "../client/kysely";

import { CHILD_RELATION, PARENT_RELATION } from "@/constants";
import type { DB } from "@/types/db/database";
import type {
  EntryAltNameInfo,
  EntryByIdArtist,
  EntryByIdResult,
  EntryTypeInfo,
  GetEntryById,
} from "@/types/entries";
import type { TagListItem } from "@/types/tags";
import { parseStringAsGeneralizedDate } from "@/utils/date";

export const fetchEntryByIdResult = async (
  db: Kysely<DB>,
  entryId: string,
): Promise<EntryByIdResult | undefined> => {
  const entry = await selectFromExtendedMusicalEntryRows(db)
    .leftJoin(
      "alternativeArtistNames",
      "musicalEntriesArtists.entryArtistNameId",
      "alternativeArtistNames.nameId",
    )
    .leftJoin(
      "musicalEntriesTags",
      "musicalEntries.entryId",
      "musicalEntriesTags.entryId",
    )
    .leftJoin("tags", "musicalEntriesTags.tagId", "tags.tagId")
    .where("musicalEntries.entryId", "=", entryId)
    .select([
      "musicalEntries.entryId",
      "musicalEntries.mainName",
      "musicalEntries.originalReleaseDate",
      "musicalEntries.comment",
      "musicalEntries.discogsUrl",
      "musicalEntries.partOfQueenCollection",
      "musicalEntries.relationToQueen",

      sql<EntryByIdArtist[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'artistId', ${sql.ref("musicalEntriesArtists.artistId")},
          'entryArtistAltNameId', ${sql.ref("musicalEntriesArtists.entryArtistNameId")},
          'isEntriesMainArtist', ${sql.ref("musicalEntriesArtists.isEntriesMainArtist")},
          'artistName', coalesce(${sql.ref("alternativeArtistNames.name")}, ${sql.ref("artists.name")}),
          'artistSortKey', coalesce(${sql.ref("artists.nameForSorting")}, ${sql.ref("artists.name")})
        )) FILTER (WHERE ${sql.ref("musicalEntriesArtists.id")} IS NOT NULL),
        '[]'::jsonb
      )`.as("artists"),

      sql<EntryTypeInfo[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'entryTypeId', ${sql.ref("musicalEntryTypes.entryTypeId")},
          'name', ${sql.ref("musicalEntryTypes.name")}
        )) FILTER (WHERE ${sql.ref("musicalEntryTypes.entryTypeId")} IS NOT NULL),
        '[]'::jsonb
      )`.as("types"),

      sql<EntryAltNameInfo[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'nameId', ${sql.ref("alternativeMusicalEntryNames.nameId")},
          'name', ${sql.ref("alternativeMusicalEntryNames.name")}
        )) FILTER (WHERE ${sql.ref("alternativeMusicalEntryNames.nameId")} IS NOT NULL),
        '[]'::jsonb
      )`.as("altNames"),

      sql<TagListItem[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'tagId', ${sql.ref("tags.tagId")},
          'tag', ${sql.ref("tags.tag")}
        )) FILTER (WHERE ${sql.ref("tags.tagId")} IS NOT NULL),
        '[]'::jsonb
      )`.as("tags"),
    ])
    .groupBy([
      "musicalEntries.entryId",
      "musicalEntries.mainName",
      "musicalEntries.originalReleaseDate",
      "musicalEntries.comment",
      "musicalEntries.discogsUrl",
      "musicalEntries.partOfQueenCollection",
      "musicalEntries.relationToQueen",
    ])
    .executeTakeFirst();

  if (!entry) {
    return entry;
  }

  const [parentEntries, childEntries] = await Promise.all([
    fetchRelatedEntries(db, entryId, PARENT_RELATION),
    fetchRelatedEntries(db, entryId, CHILD_RELATION),
  ]);

  const { discogsUrl, ...entryRest } = entry;

  return {
    ...entryRest,
    discogsUrls: parseDiscogsUrls(discogsUrl),
    originalReleaseDate: parseStringAsGeneralizedDate(
      entry.originalReleaseDate,
    ),
    parentEntries,
    childEntries,
  };
};

export const getEntryById: GetEntryById = (entryId, dbSource) =>
  fetchEntryByIdResult(dbClient(dbSource), entryId);

const parseDiscogsUrls = (discogsUrl: string | null): string[] =>
  discogsUrl === null
    ? []
    : discogsUrl
        .split(",")
        .map((url) => url.trim())
        .filter((url) => url !== "");
