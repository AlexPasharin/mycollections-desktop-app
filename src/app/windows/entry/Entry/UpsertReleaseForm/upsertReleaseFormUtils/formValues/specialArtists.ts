import {
  compareArtistsForDisplay,
  newArtistRow,
  type UpsertArtistRow,
} from "@/app/components/UpsertArtistsSection/upsertArtistRow";
import type { ReleaseByIdResult } from "@/types/releases";

/** Main artists first, then by sorting name (falling back to name). */
export const specialArtistsToFormValue = (
  specialArtists: ReleaseByIdResult["specialArtists"] | undefined,
): UpsertArtistRow[] =>
  [...(specialArtists ?? [])]
    .sort((a, b) =>
      compareArtistsForDisplay(
        {
          isMainArtist: a.isReleasesMainArtist ?? false,
          sortKey: a.artistSortKey,
        },
        {
          isMainArtist: b.isReleasesMainArtist ?? false,
          sortKey: b.artistSortKey,
        },
      ),
    )
    .map(({ artistId, entryArtistAltNameId, isReleasesMainArtist }) =>
      newArtistRow({
        artistId,
        entryArtistAltNameId: entryArtistAltNameId ?? "",
        isMainArtist: isReleasesMainArtist ?? false,
      }),
    );
