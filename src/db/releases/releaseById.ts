import { sql } from "kysely";

import { dbClient } from "../client/kysely";

import { CHILD_RELATION, PARENT_RELATION } from "@/constants";
import type { DbSource } from "@/db/db-source";
import type { RelatedItemRelation } from "@/types/common";
import type {
  GetReleaseById,
  RelatedReleaseArtist,
  RelatedReleaseItem,
  ReleaseByIdResult,
  ReleaseFormatOfReleaseItem,
  ReleaseSpecialArtistItem,
} from "@/types/releases";
import type { TagListItem } from "@/types/tags";
import { parseStringAsGeneralizedDate } from "@/utils/date";
import {
  releaseCatNumbersSchema,
  releaseCountriesSchema,
  releaseMatrixRunoutSchema,
} from "@/validation";

const musicalReleaseColumns = [
  "musicalReleases.releaseId",
  "musicalReleases.releaseVersion",
  "musicalReleases.releaseDate",
  "musicalReleases.discogsUrl",
  "musicalReleases.countries",
  "musicalReleases.catalogueNumbers",
  "musicalReleases.matrixRunout",
  "musicalReleases.comment",
  "musicalReleases.conditionProblems",
  "musicalReleases.partOfQueenCollection",
  "musicalReleases.relationToQueen",
  "musicalReleases.entryId",
] as const;

export const getReleaseById: GetReleaseById = async (releaseId, dbSource) => {
  const release = await dbClient(dbSource)
    .selectFrom("musicalReleases")
    .leftJoin(
      "alternativeMusicalEntryNames",
      "musicalReleases.releaseAlternativeNameId",
      "alternativeMusicalEntryNames.nameId",
    )
    .leftJoin(
      "musicalReleasesTags",
      "musicalReleases.releaseId",
      "musicalReleasesTags.releaseId",
    )
    .leftJoin("tags", "musicalReleasesTags.tagId", "tags.tagId")
    .leftJoin(
      "formatsOfReleases",
      "musicalReleases.releaseId",
      "formatsOfReleases.releaseId",
    )
    .leftJoin(
      "releasesFormats",
      "formatsOfReleases.formatId",
      "releasesFormats.formatId",
    )
    .where("musicalReleases.releaseId", "=", releaseId)
    .select([
      ...musicalReleaseColumns,
      "alternativeMusicalEntryNames.nameId as alternativeNameId",
      "alternativeMusicalEntryNames.name as alternativeNameValue",
      sql<TagListItem[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'tagId', ${sql.ref("tags.tagId")},
          'tag', ${sql.ref("tags.tag")}
        )) FILTER (WHERE ${sql.ref("tags.tagId")} IS NOT NULL),
        '[]'::jsonb
      )`.as("tags"),
      sql<ReleaseFormatOfReleaseItem[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'id', ${sql.ref("formatsOfReleases.id")},
          'jukeboxHole', ${sql.ref("formatsOfReleases.jukeboxHole")},
          'pictureSleeve', ${sql.ref("formatsOfReleases.pictureSleeve")},
          'speed', ${sql.ref("formatsOfReleases.speed")},
          'amount', ${sql.ref("formatsOfReleases.amount")},
          'formatId', ${sql.ref("releasesFormats.formatId")},
          'shortName', ${sql.ref("releasesFormats.shortName")}
        )) FILTER (WHERE ${sql.ref("formatsOfReleases.id")} IS NOT NULL),
        '[]'::jsonb
      )`.as("formats"),
    ])
    .groupBy([
      ...musicalReleaseColumns,
      "alternativeMusicalEntryNames.nameId",
      "alternativeMusicalEntryNames.name",
    ])
    .executeTakeFirst();

  if (!release) {
    return release;
  }

  const {
    countries,
    catalogueNumbers,
    matrixRunout,
    releaseDate,
    alternativeNameId,
    alternativeNameValue,
    ...rest
  } = release;

  const [parentReleases, childReleases, specialArtists] = await Promise.all([
    fetchParentReleases(releaseId, dbSource),
    fetchChildReleases(releaseId, dbSource),
    fetchReleaseSpecialArtists(releaseId, dbSource),
  ]);

  return {
    ...rest,
    alternativeName:
      alternativeNameId && alternativeNameValue
        ? { nameId: alternativeNameId, name: alternativeNameValue }
        : null,
    releaseDate: parseStringAsGeneralizedDate(releaseDate),
    countries: getReleaseCountries(countries),
    catalogueNumbers: getReleaseCatNumbers(catalogueNumbers),
    matrixRunout: getReleaseMatrixRunout(matrixRunout),
    specialArtists,
    parentReleases,
    childReleases,
  };
};

const fetchReleaseSpecialArtists = (
  releaseId: string,
  dbSource: DbSource,
): Promise<ReleaseSpecialArtistItem[]> =>
  dbClient(dbSource)
    .selectFrom("musicalReleaseSpecialArtists")
    .innerJoin(
      "artists",
      "musicalReleaseSpecialArtists.artistId",
      "artists.artistId",
    )
    .leftJoin(
      "alternativeArtistNames",
      "musicalReleaseSpecialArtists.entryArtistNameId",
      "alternativeArtistNames.nameId",
    )
    .where("musicalReleaseSpecialArtists.releaseId", "=", releaseId)
    .select([
      "musicalReleaseSpecialArtists.artistId",
      "musicalReleaseSpecialArtists.entryArtistNameId as entryArtistAltNameId",
      "musicalReleaseSpecialArtists.isReleasesMainArtist",
      "musicalReleaseSpecialArtists.artistNotIncluded",
      sql<string>`coalesce(${sql.ref("alternativeArtistNames.name")}, ${sql.ref("artists.name")})`.as(
        "artistName",
      ),
      sql<string>`coalesce(${sql.ref("artists.nameForSorting")}, ${sql.ref("artists.name")})`.as(
        "artistSortKey",
      ),
    ])
    .execute();

/** Parses and validates release countries JSON.
 * On success returns the validated value (country codes); on failure returns the raw JSON and an error message.
 */
const getReleaseCountries = (
  countries: unknown,
): ReleaseByIdResult["countries"] => {
  const countriesValidation = releaseCountriesSchema.safeParse(countries);

  if (!countriesValidation.success) {
    // SHOULD NOT NORMALLY HAPPEN BC OF TRIGGER ON MUSICAL_RELEASES TABLES
    return {
      rawJson: countries,
      error: "Could not be parsed to countries schema",
    };
  }

  return countriesValidation.data;
};

/** Parses and validates release catalogue numbers JSON
 * On success returns the validated value; on failure returns the raw JSON and an error message.
 */
const getReleaseCatNumbers = (
  catalogueNumbers: unknown,
): ReleaseByIdResult["catalogueNumbers"] => {
  const validation = releaseCatNumbersSchema.safeParse(catalogueNumbers);

  if (!validation.success) {
    // SHOULD NOT NORMALLY HAPPEN BC OF TRIGGER ON MUSICAL_RELEASES TABLES
    return {
      rawJson: catalogueNumbers,
      error: "Could not be parsed to catalogue numbers schema",
    };
  }

  return validation.data;
};

/** Parses and validates release matrix / runout JSON
 * On success returns the validated value; on failure returns the raw JSON and an error message.
 */
const getReleaseMatrixRunout = (
  matrixRunout: unknown,
): ReleaseByIdResult["matrixRunout"] => {
  const validation = releaseMatrixRunoutSchema.safeParse(matrixRunout);

  if (!validation.success) {
    // SHOULD NOT NORMALLY HAPPEN BC OF TRIGGER ON MUSICAL_RELEASES TABLES
    return {
      rawJson: matrixRunout,
      error: "Could not be parsed to matrix / runout schema",
    };
  }

  return validation.data;
};

const fetchParentReleases = (
  releaseId: string,
  dbSource: DbSource,
): Promise<RelatedReleaseItem[]> =>
  fetchRelatedReleases(releaseId, dbSource, PARENT_RELATION);

const fetchChildReleases = (
  releaseId: string,
  dbSource: DbSource,
): Promise<RelatedReleaseItem[]> =>
  fetchRelatedReleases(releaseId, dbSource, CHILD_RELATION);

const fetchRelatedReleases = (
  releaseId: string,
  dbSource: DbSource,
  relation: RelatedItemRelation,
): Promise<RelatedReleaseItem[]> => {
  const isParentRelation = relation === PARENT_RELATION;

  const relatedReleaseJoinColumn = isParentRelation
    ? "parentMusicalReleases.parentReleaseId"
    : "parentMusicalReleases.childReleaseId";

  const currentReleaseFilterColumn = isParentRelation
    ? "parentMusicalReleases.childReleaseId"
    : "parentMusicalReleases.parentReleaseId";

  return dbClient(dbSource)
    .selectFrom("parentMusicalReleases")
    .innerJoin(
      "musicalReleases",
      relatedReleaseJoinColumn,
      "musicalReleases.releaseId",
    )
    .innerJoin(
      "musicalEntries",
      "musicalReleases.entryId",
      "musicalEntries.entryId",
    )
    .leftJoin(
      "musicalEntriesArtists",
      "musicalEntries.entryId",
      "musicalEntriesArtists.entryId",
    )
    .leftJoin("artists", "musicalEntriesArtists.artistId", "artists.artistId")
    .leftJoin(
      "alternativeArtistNames",
      "musicalEntriesArtists.entryArtistNameId",
      "alternativeArtistNames.nameId",
    )
    .where(currentReleaseFilterColumn, "=", releaseId)
    .select([
      "musicalReleases.releaseId",
      "musicalReleases.releaseVersion",
      "musicalEntries.entryId",
      "musicalEntries.mainName as entryMainName",
      "parentMusicalReleases.childReleaseOrderNumber",
      sql<RelatedReleaseArtist[]>`coalesce(
        jsonb_agg(DISTINCT jsonb_build_object(
          'isEntriesMainArtist', ${sql.ref("musicalEntriesArtists.isEntriesMainArtist")},
          'artistName', coalesce(${sql.ref("alternativeArtistNames.name")}, ${sql.ref("artists.name")})
        )) FILTER (WHERE ${sql.ref("musicalEntriesArtists.id")} IS NOT NULL),
        '[]'::jsonb
      )`.as("artists"),
    ])
    .groupBy([
      "musicalReleases.releaseId",
      "musicalReleases.releaseVersion",
      "musicalEntries.entryId",
      "musicalEntries.mainName",
      "parentMusicalReleases.childReleaseOrderNumber",
    ])
    .orderBy("parentMusicalReleases.childReleaseOrderNumber", "asc")
    .orderBy("musicalEntries.mainName", "asc")
    .orderBy("musicalReleases.releaseId", "asc")
    .execute();
};
