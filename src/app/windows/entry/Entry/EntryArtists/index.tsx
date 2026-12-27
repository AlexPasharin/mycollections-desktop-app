import { type FC } from "react";

import api from "../../api";

import ArtistsAttribution from "@/app/components/ArtistsAttribution";
import type { DbSource } from "@/db/db-source";
import type { EntryByIdArtist } from "@/types/entries";

type EntryArtistsProps = {
  artists: EntryByIdArtist[];
  primaryDbSource: DbSource;
};

const EntryArtists: FC<EntryArtistsProps> = ({ artists, primaryDbSource }) => (
  <ArtistsAttribution
    artists={artists.map(
      ({ artistId, artistName, isEntriesMainArtist, artistSortKey }) => ({
        artistId,
        artistName,
        isMainArtist: isEntriesMainArtist,
        sortKey: artistSortKey,
      }),
    )}
    onOpenArtist={(artistId) => {
      api.openNewArtistWindow({
        artistId,
        source: primaryDbSource,
      });
    }}
    emptyMessage="(Entry has no artists, please update database)"
  />
);

export default EntryArtists;
