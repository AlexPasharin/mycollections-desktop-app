import type { Kysely } from "kysely";

import type { DB } from "@/types/db/database";
import type { MusicalReleaseSpecialArtistInput } from "@/types/releases";

export const insertReleaseSpecialArtists = async (
  trx: Kysely<DB>,
  releaseId: string,
  specialArtists: MusicalReleaseSpecialArtistInput[],
) => {
  if (specialArtists.length > 0) {
    await trx
      .insertInto("musicalReleaseSpecialArtists")
      .values(
        specialArtists.map(
          ({
            artistId,
            entryArtistAltNameId,
            isReleasesMainArtist,
            artistNotIncluded,
          }) => ({
            releaseId,
            artistId,
            entryArtistNameId: entryArtistAltNameId,
            isReleasesMainArtist,
            artistNotIncluded,
          }),
        ),
      )
      .execute();
  }
};
