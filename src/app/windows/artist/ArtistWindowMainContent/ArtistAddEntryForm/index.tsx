import { useEffect, useRef, useState, type FC, type RefObject } from "react";

import ArtistAddEntrySuccess from "./ArtistAddEntrySuccess";

import api from "../../api";

import UpsertEntryForm from "@/app/components/UpsertEntryForm";
import type { UpsertEntryFormPersistedState } from "@/app/components/UpsertEntryForm/upsertEntryFormUtils/formValues";
import type { DbSource } from "@/db/db-source";
import type { EntryByIdResult } from "@/types/entries";
import type { FormFeedback } from "@/types/form";
import type { TagListItem } from "@/types/tags";

type ArtistAddEntryFormProps = {
  artistId: string;
  primaryDbSource: DbSource;
  createEntryDraftRef: RefObject<UpsertEntryFormPersistedState | null>;
  onEntrySaved: (feedback: FormFeedback) => void;
};

const ArtistAddEntryForm: FC<ArtistAddEntryFormProps> = ({
  artistId,
  primaryDbSource,
  createEntryDraftRef,
  onEntrySaved,
}) => {
  const [tags, setTags] = useState<TagListItem[]>([]);
  const [tagsLoading, setTagsLoading] = useState(false);
  const [tagsLoadFailed, setTagsLoadFailed] = useState(false);
  const [savedEntry, setSavedEntry] = useState<EntryByIdResult | null>(null);

  const fetchTagsTokenRef = useRef(0);
  const tagsDbSourceRef = useRef<DbSource | null>(null);

  useEffect(() => {
    if (tagsDbSourceRef.current === primaryDbSource) {
      return;
    }

    const token = ++fetchTagsTokenRef.current;
    setTagsLoading(true);
    setTagsLoadFailed(false);

    api
      .fetchTags(primaryDbSource)
      .then((tagsData) => {
        if (token !== fetchTagsTokenRef.current) {
          return;
        }

        setTags(tagsData);
        tagsDbSourceRef.current = primaryDbSource;
        setTagsLoading(false);
      })
      .catch((error: unknown) => {
        console.error("Error fetching tags", error);

        if (token !== fetchTagsTokenRef.current) {
          return;
        }

        setTagsLoadFailed(true);
        setTagsLoading(false);
      });

    return () => {
      fetchTagsTokenRef.current += 1;
    };
  }, [primaryDbSource]);

  useEffect(() => {
    setSavedEntry(null);
  }, [primaryDbSource]);

  const handleEntrySaved = (entry: EntryByIdResult, feedback: FormFeedback) => {
    createEntryDraftRef.current = null;
    setSavedEntry(entry);
    onEntrySaved(feedback);
  };

  if (savedEntry) {
    return (
      <ArtistAddEntrySuccess
        entry={savedEntry}
        primaryDbSource={primaryDbSource}
        onDismiss={() => {
          setSavedEntry(null);
        }}
      />
    );
  }

  return (
    <UpsertEntryForm
      mode="create"
      artistId={artistId}
      primaryDbSource={primaryDbSource}
      tags={tags}
      tagsLoading={tagsLoading}
      tagsLoadFailed={tagsLoadFailed}
      api={{
        fetchEntryTypes: api.fetchEntryTypes,
        queryArtists: api.queryArtists,
        getArtistById: api.getArtistById,
        openNewArtistWindow: api.openNewArtistWindow,
        createMusicalEntry: api.createMusicalEntry,
      }}
      restoredState={createEntryDraftRef.current}
      onPersistState={(state) => {
        createEntryDraftRef.current = state;
      }}
      onEntrySaved={handleEntrySaved}
    />
  );
};

export default ArtistAddEntryForm;
