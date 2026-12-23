import type {
  UpsertEntryAltNameRow,
  UpsertEntryRelatedEntryRow,
  ValidatedUpsertEntryFormDraft,
} from "./formValues";

import type { UpsertArtistRow } from "@/app/components/UpsertArtistsSection/upsertArtistRow";
import type {
  MusicalEntryArtistInput,
  MusicalEntryRelatedEntryInput,
} from "@/types/entries";
import { nullIfEmpty } from "@/utils/common";
import { generalizedDateToString } from "@/utils/date";

type UpsertMusicalEntryRow = {
  mainName: string;
  originalReleaseDate: string | null;
  discogsUrl: string | null;
  comment: string | null;
  partOfQueenCollection: boolean;
  relationToQueen: string | null;
};

type UpsertMusicalEntryInputPayload = {
  entry: UpsertMusicalEntryRow;
  artists: MusicalEntryArtistInput[];
  tagIds: string[];
  typeIds: string[];
  altNames: UpsertEntryAltNameRow[];
  relatedEntries: MusicalEntryRelatedEntryInput[];
};

export const toUpsertMusicalEntryInput = ({
  mainName,
  originalReleaseDate,
  discogsUrls,
  comment,
  selectedTags,
  selectedTypes,
  artists,
  altNames,
  relatedEntries,
  partOfQueenCollection,
  relationToQueen,
}: ValidatedUpsertEntryFormDraft): UpsertMusicalEntryInputPayload => ({
  entry: {
    mainName,
    originalReleaseDate: generalizedDateToString(originalReleaseDate),
    discogsUrl: nullIfEmpty(discogsUrls.map(({ url }) => url).join(",")),
    comment: nullIfEmpty(comment),
    partOfQueenCollection,
    relationToQueen: partOfQueenCollection
      ? nullIfEmpty(relationToQueen)
      : null,
  },
  artists: toArtistsFromForm(artists),
  tagIds: Array.from(selectedTags),
  typeIds: Array.from(selectedTypes),
  altNames,
  relatedEntries: toRelatedEntriesFromForm(relatedEntries),
});

export const toArtistsFromForm = (
  rows: UpsertArtistRow[],
): MusicalEntryArtistInput[] =>
  rows.map(({ artistId, entryArtistAltNameId, isMainArtist }) => ({
    artistId,
    entryArtistAltNameId: nullIfEmpty(entryArtistAltNameId),
    isEntriesMainArtist: isMainArtist,
  }));

export const toRelatedEntriesFromForm = (
  rows: UpsertEntryRelatedEntryRow[],
): MusicalEntryRelatedEntryInput[] =>
  rows.map(({ entryId, relation, orderNumber }) => ({
    relatedEntryId: entryId,
    relation,
    childEntryOrderNumber: parseInt(orderNumber, 10), // orderNumber is guaranteed to be a positive integer by the form validator
  }));
