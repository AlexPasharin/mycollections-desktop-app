import {
  newArtistRow,
  type UpsertArtistRow,
} from "@/app/components/UpsertArtistsSection/upsertArtistRow";
import type { EntryByIdResult } from "@/types/entries";
import type { ReleaseByIdResult } from "@/types/releases";
import { compareArtistsForDisplay } from "@/utils/artist";
import { getReleaseArtists } from "@/utils/releases";

export const releaseArtistsFormValue = (
  entry: EntryByIdResult,
  release?: ReleaseByIdResult,
): UpsertArtistRow[] =>
  getReleaseArtists(entry, release)
    .sort(compareArtistsForDisplay)
    .map(({ artistId, entryArtistAltNameId, isMainArtist }) =>
      newArtistRow({
        artistId,
        entryArtistAltNameId: entryArtistAltNameId ?? "",
        isMainArtist: isMainArtist ?? false,
      }),
    );
