import {
  validateAltNames,
  validateArtists,
  validateEntryDiscogsUrls,
  validateRelatedEntries,
} from "./validation";

import type { GeneralizedDateFormInputValue } from "@/app/components/GeneralizedDateFormInput";
import {
  newArtistRow,
  type UpsertArtistRow,
} from "@/app/components/UpsertArtistsSection/upsertArtistRow";
import { CHILD_RELATION, PARENT_RELATION } from "@/constants";
import type { DbSource } from "@/db/db-source";
import type { RelatedItemRelation } from "@/types/common";
import type { GeneralizedDate } from "@/types/date";
import type { EntryByIdResult } from "@/types/entries";
import type {
  RelatedOrderedItemRow,
  InitialFormStateValue,
  FormStateType,
} from "@/types/form";
import type { TagId } from "@/types/tags";
import { compareArtistsForDisplay } from "@/utils/artist";
import { withNewId } from "@/utils/id";
import {
  validateOptionalTrimmedText,
  validatePassThrough,
  validateReleaseDate,
  validateRequiredTrimmedText,
} from "@/validation";

export type UpsertEntryFormEntry = Omit<
  EntryByIdResult,
  "originalReleaseDate"
> & {
  originalReleaseDate: GeneralizedDate | null;
};

export type UpsertEntryAltNameRow = {
  id: string;
  nameId?: string;
  name: string;
};

export const defaultAltNameRow = (name = ""): UpsertEntryAltNameRow =>
  withNewId({ name });

export type UpsertEntryDiscogsUrlRow = {
  id: string;
  url: string;
};

export const defaultDiscogsUrlRow = (url = ""): UpsertEntryDiscogsUrlRow =>
  withNewId({ url });

export type UpsertEntryRelatedEntryRow = RelatedOrderedItemRow & {
  entryId: string;
};

export type ValidUpsertEntryRelatedEntryRow = UpsertEntryRelatedEntryRow & {
  relation: RelatedItemRelation;
};

export const defaultRelatedEntryRow = (
  childEntryOrderNumber: number | null,
): UpsertEntryRelatedEntryRow =>
  withNewId({
    entryId: "",
    relation: "child",
    orderNumber:
      childEntryOrderNumber === null ? "" : String(childEntryOrderNumber),
  });

export type UpsertEntryFormDraft = {
  mainName: string;
  originalReleaseDate: GeneralizedDateFormInputValue;
  discogsUrls: UpsertEntryDiscogsUrlRow[];
  comment: string;
  selectedTags: Set<TagId>;
  selectedTypes: Set<string>;
  artists: UpsertArtistRow[];
  altNames: UpsertEntryAltNameRow[];
  relatedEntries: UpsertEntryRelatedEntryRow[];
  partOfQueenCollection: boolean;
  relationToQueen: string;
};

export type ValidatedUpsertEntryFormDraft = Omit<
  UpsertEntryFormDraft,
  "relatedEntries"
> & {
  relatedEntries: ValidUpsertEntryRelatedEntryRow[];
};

type UpsertEntryFormInitialState = InitialFormStateValue<
  UpsertEntryFormDraft,
  ValidatedUpsertEntryFormDraft
>;

export type UpsertEntryFormState = FormStateType<
  UpsertEntryFormDraft,
  ValidatedUpsertEntryFormDraft
>;

export type UpsertEntryFormPersistedState = {
  form: UpsertEntryFormInitialState;
  checkedDbSources: ReadonlySet<DbSource>;
};

type InitialUpsertEntryFormDraftArgs = {
  entry?: UpsertEntryFormEntry | undefined;
  defaultArtistId?: string | undefined;
};

export const initialUpsertEntryFormDraft = ({
  entry,
  defaultArtistId,
}: InitialUpsertEntryFormDraftArgs): UpsertEntryFormInitialState => {
  const {
    mainName,
    originalReleaseDate,
    discogsUrls,
    comment,
    partOfQueenCollection,
    relationToQueen,
    tags,
    types,
    artists,
    altNames,
    parentEntries,
    childEntries,
  } = entry ?? {};

  const tagIds = tags?.map((tag) => tag.tagId) ?? [];
  const typeIds = types?.map((type) => type.entryTypeId) ?? [];

  const artistRows = artistsToFormValue(artists, defaultArtistId);

  const altNameRows =
    altNames?.map(({ nameId, name }) => ({
      id: nameId,
      nameId,
      name,
    })) ?? [];

  const relatedEntries = relatedEntriesToFormValue(parentEntries, childEntries);

  return {
    mainName: {
      value: mainName ?? "",
      validationFn: (state) =>
        validateRequiredTrimmedText(
          state.mainName.value,
          "Main name is required.",
        ),
    },
    originalReleaseDate: {
      value: {
        year: String(originalReleaseDate?.year ?? ""),
        month: String(originalReleaseDate?.month ?? ""),
        day: String(originalReleaseDate?.day ?? ""),
      },
      validationFn: (state) =>
        validateReleaseDate(state.originalReleaseDate.value),
    },
    discogsUrls: {
      value: (discogsUrls ?? [""]).map((url) => defaultDiscogsUrlRow(url)),
      validationFn: validateEntryDiscogsUrls,
    },
    comment: {
      value: comment ?? "",
      validationFn: (state) => validateOptionalTrimmedText(state.comment.value),
    },
    selectedTags: {
      value: new Set(tagIds),
      validationFn: (state) => validatePassThrough(state.selectedTags.value),
    },
    selectedTypes: {
      value: new Set(typeIds),
      validationFn: (state) => validatePassThrough(state.selectedTypes.value),
    },
    artists: {
      value: artistRows,
      validationFn: validateArtists,
    },
    altNames: {
      value: altNameRows,
      validationFn: validateAltNames,
    },
    relatedEntries: {
      value: relatedEntries,
      validationFn: validateRelatedEntries,
    },
    partOfQueenCollection: {
      value: partOfQueenCollection ?? false,
      validationFn: (state) =>
        validatePassThrough(state.partOfQueenCollection.value),
    },
    relationToQueen: {
      value: relationToQueen ?? "",
      validationFn: (state) =>
        validateOptionalTrimmedText(state.relationToQueen.value),
    },
  };
};

const artistsToFormValue = (
  artists: EntryByIdResult["artists"] | undefined,
  defaultArtistId: string | undefined,
): UpsertArtistRow[] => {
  if (artists !== undefined) {
    return [...artists]
      .sort((a, b) =>
        compareArtistsForDisplay(
          {
            isMainArtist: a.isEntriesMainArtist ?? false,
            sortKey: a.artistSortKey,
          },
          {
            isMainArtist: b.isEntriesMainArtist ?? false,
            sortKey: b.artistSortKey,
          },
        ),
      )
      .map(({ artistId, entryArtistAltNameId, isEntriesMainArtist }) =>
        newArtistRow({
          artistId,
          entryArtistAltNameId: entryArtistAltNameId ?? "",
          isMainArtist: isEntriesMainArtist ?? false,
        }),
      );
  }

  if (defaultArtistId) {
    return [
      newArtistRow({
        artistId: defaultArtistId,
        isMainArtist: true,
      }),
    ];
  }

  return [];
};

const relatedEntriesToFormValue = (
  parentEntries: EntryByIdResult["parentEntries"] | undefined,
  childEntries: EntryByIdResult["childEntries"] | undefined,
): ValidUpsertEntryRelatedEntryRow[] => [
  ...(parentEntries ?? []).map(({ entryId, childEntryOrderNumber }) =>
    withNewId({
      entryId: entryId,
      relation: PARENT_RELATION as RelatedItemRelation,
      orderNumber: String(childEntryOrderNumber),
    }),
  ),
  ...(childEntries ?? []).map(({ entryId, childEntryOrderNumber }) =>
    withNewId({
      entryId: entryId,
      relation: CHILD_RELATION as RelatedItemRelation,
      orderNumber: String(childEntryOrderNumber),
    }),
  ),
];
