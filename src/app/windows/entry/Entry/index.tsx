import { useEffect, useMemo, useRef, useState, type FC } from "react";

import EntryArtists from "./EntryArtists";
import EntryDetailsPanel from "./EntryDetailsPanel";
import EntryReleases from "./EntryReleases";
import type { UpsertReleaseFormTabSharedData } from "./types";
import UpsertReleaseForm from "./UpsertReleaseForm";
import { type UpsertReleaseFormInitialState } from "./UpsertReleaseForm/upsertReleaseFormUtils/formValues";

import FeedbackSection from "@/app/components/FeedbackSection";
import Tabs from "@/app/components/Tabs";
import UpsertEntryForm from "@/app/components/UpsertEntryForm";
import type { UpsertEntryFormPersistedState } from "@/app/components/UpsertEntryForm/upsertEntryFormUtils/formValues";
import api from "@/app/windows/entry/api";
import type { DbSource } from "@/db/db-source";
import { ALL_DB_SOURCES } from "@/db/db-source-options";
import type { CountryListItem } from "@/types/countries";
import type { EntryByIdResult } from "@/types/entries";
import type { FormFeedback } from "@/types/form";
import type { ReleasesFormatListItem } from "@/types/formats";
import type { LabelListItem } from "@/types/labels";
import type { ReleaseByIdResult } from "@/types/releases";
import type { TagListItem } from "@/types/tags";
import { sanitizeReleaseDate } from "@/utils/date";
import { formFeedbackInitialValue } from "@/utils/form";

type EntryProps = {
  entry: EntryByIdResult;
  primaryDbSource: DbSource;
  onEntryUpdated: (entry: EntryByIdResult) => void;
};

const readFocusedReleaseIdFromUrl = (): string | null =>
  new URLSearchParams(window.location.search).get("releaseId");

const readSpecialArtistIdFromUrl = (): string | null =>
  new URLSearchParams(window.location.search).get("specialArtist");

type EntryTab =
  | { id: "releases" | "editEntry"; data?: never }
  | {
      id: "releaseUpsertForm";
      data: UpsertReleaseFormTabSharedData;
    };

type EntryTabId = EntryTab["id"];

const upsertReleaseFormTabInitialStateDate = {
  mode: "create" as const,
  dbSources: new Set(ALL_DB_SOURCES) as ReadonlySet<DbSource>,
};

const entryTabInitialState = (id: EntryTabId): EntryTab => {
  if (id === "releaseUpsertForm") {
    return {
      id,
      data: upsertReleaseFormTabInitialStateDate,
    };
  }

  return { id };
};

/** Stable ids for this tablist (single Entry view per document). */
const RELEASES_TAB_ID = "releases-tab";
const RELEASES_PANEL_ID = "releases-panel";
const ADD_RELEASE_TAB_ID = "add-release-tab";
const ADD_RELEASE_PANEL_ID = "add-release-panel";
const EDIT_ENTRY_TAB_ID = "edit-entry-tab";
const EDIT_ENTRY_PANEL_ID = "edit-entry-panel";
const EDIT_ENTRY_UPDATE_NOTIFICATIONS_ID = "edit-entry-update-notifications";
const EDIT_ENTRY_UPDATE_ERRORS_ID = "edit-entry-update-errors";

const Entry: FC<EntryProps> = ({ entry, primaryDbSource, onEntryUpdated }) => {
  const [upsertReleaseFormDbSources, setUpsertReleaseFormDbSources] = useState<
    ReadonlySet<DbSource>
  >(new Set(ALL_DB_SOURCES));
  const [focusedReleaseId, setFocusedReleaseId] = useState<string | null>(
    readFocusedReleaseIdFromUrl,
  );
  const [specialArtistId, setSpecialArtistId] = useState<string | null>(
    readSpecialArtistIdFromUrl,
  );
  const isFocusedReleaseView = focusedReleaseId !== null;
  const isSpecialArtistView = specialArtistId !== null;
  const isRestrictedReleasesView = isFocusedReleaseView || isSpecialArtistView;
  const [activeTab, setActiveTab] = useState<EntryTab>(
    entryTabInitialState("releases"),
  );

  const [tags, setTags] = useState<TagListItem[]>([]);
  const [tagsLoading, setTagsLoading] = useState(true);
  const [tagsLoadFailed, setTagsLoadFailed] = useState(false);

  const upsertReleaseFormStateRef =
    useRef<UpsertReleaseFormInitialState | null>(null);

  const setUpsertReleaseFormStateRef = (
    state: UpsertReleaseFormInitialState | null,
  ) => {
    upsertReleaseFormStateRef.current = state;
  };

  const editEntryDraftRef = useRef<UpsertEntryFormPersistedState | null>(null);

  const [allFormats, setAllFormats] = useState<ReleasesFormatListItem[]>([]);
  const [labels, setLabels] = useState<LabelListItem[]>([]);
  const [addReleaseReferenceDataLoading, setAddReleaseReferenceDataLoading] =
    useState(true);
  const [
    addReleaseReferenceDataLoadFailed,
    setAddReleaseReferenceDataLoadFailed,
  ] = useState(false);
  const addReleaseReferenceDataDbSourceRef = useRef<DbSource | null>(null);

  const [allCountries, setAllCountries] = useState<CountryListItem[]>([]);
  const [countriesLoading, setCountriesLoading] = useState(true);
  const [countriesLoadFailed, setCountriesLoadFailed] = useState(false);
  const countriesDbSourceRef = useRef<DbSource | null>(null);

  const [latestUpdateEntryFeedback, setLatestUpdateEntryFeedback] =
    useState<FormFeedback>(formFeedbackInitialValue);

  const [latestAddedReleaseId, setLatestAddedReleaseId] = useState<string>();
  const [
    latestCreateReleaseNotifications,
    setLatestCreateReleaseNotifications,
  ] = useState<string[]>([]);
  const [latestCreateReleaseErrors, setLatestCreateReleaseErrors] = useState<
    string[]
  >([]);
  const [latestUpdatedReleaseId, setLatestUpdatedReleaseId] =
    useState<string>();
  const [
    latestUpdateReleaseNotifications,
    setLatestUpdateReleaseNotifications,
  ] = useState<string[]>([]);
  const [latestUpdateReleaseErrors, setLatestUpdateReleaseErrors] = useState<
    string[]
  >([]);

  const activeTabId = activeTab.id;
  const upsertReleaseFormTabData = activeTab.data;
  const isUpsertReleaseFormUpdateMode =
    upsertReleaseFormTabData?.mode === "update";

  const handleTabChange = (tabId: EntryTabId) => {
    setActiveTab(entryTabInitialState(tabId));
  };

  const handleReleaseCreated = (
    releaseId: string | undefined,
    notifications: string[],
    errors: string[],
  ) => {
    setLatestAddedReleaseId(releaseId);
    setLatestCreateReleaseNotifications(notifications);
    setLatestCreateReleaseErrors(errors);
    handleTabChange("releases");
  };

  const handleEntryUpdated = (
    updatedEntry: EntryByIdResult,
    feedback: FormFeedback,
  ) => {
    onEntryUpdated(updatedEntry);
    setLatestUpdateEntryFeedback(feedback);
  };

  const sanitizedEntry = useMemo(
    () => ({
      ...entry,
      originalReleaseDate: sanitizeReleaseDate(entry.originalReleaseDate),
    }),
    [entry],
  );

  const handleReleaseUpdated = (
    releaseId: string,
    notifications: string[],
    errors: string[],
  ) => {
    setLatestUpdatedReleaseId(releaseId);
    setLatestUpdateReleaseNotifications(notifications);
    setLatestUpdateReleaseErrors(errors);
    handleTabChange("releases");
  };

  const handleEditRelease = (release: ReleaseByIdResult) => {
    setUpsertReleaseFormStateRef(null);
    setActiveTab({
      id: "releaseUpsertForm",
      data: {
        mode: "update",
        releaseId: release.releaseId,
        releaseBlueprint: release,
      },
    });
  };

  const handleUseReleaseAsBlueprint = (
    releaseBlueprint: ReleaseByIdResult | undefined,
  ) => {
    setUpsertReleaseFormStateRef(null);

    setActiveTab((tab) => {
      const mode = tab.data?.mode ?? "create";

      if (mode === "create" || !releaseBlueprint) {
        return {
          id: "releaseUpsertForm",
          data: {
            mode: "create",
            releaseBlueprint,
          },
        };
      }

      return {
        id: "releaseUpsertForm",
        data: {
          mode: "update",
          releaseId: tab.data?.releaseId ?? releaseBlueprint.releaseId,
          releaseBlueprint,
        },
      };
    });
  };

  useEffect(() => {
    setUpsertReleaseFormStateRef(null);
    setActiveTab((tab) => entryTabInitialState(tab.id));

    setTagsLoadFailed(false);
    tagsDbSourceRef.current = null;

    setTags([]);
    setAllFormats([]);
    setLabels([]);
    setAllCountries([]);

    setCountriesLoadFailed(false);
    countriesDbSourceRef.current = null;
    setAddReleaseReferenceDataLoadFailed(false);
    addReleaseReferenceDataDbSourceRef.current = null;
    editEntryDraftRef.current = null;
  }, [entry.entryId]);

  const tagsDbSourceRef = useRef<DbSource | null>(null);

  useEffect(() => {
    if (
      (activeTabId !== "releaseUpsertForm" && activeTabId !== "editEntry") ||
      tagsDbSourceRef.current === primaryDbSource
    ) {
      return;
    }

    let cancelled = false;
    setTagsLoading(true);
    setTagsLoadFailed(false);

    api
      .fetchTags(primaryDbSource)
      .then((tagsData) => {
        if (cancelled) {
          return;
        }

        setTags(tagsData);
        tagsDbSourceRef.current = primaryDbSource;
      })
      .catch((error: unknown) => {
        console.error("Error fetching tags", error);

        if (cancelled) {
          return;
        }

        setTagsLoadFailed(true);
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setTagsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTabId, primaryDbSource]);

  useEffect(() => {
    if (
      (activeTabId !== "releaseUpsertForm" && activeTabId !== "releases") ||
      countriesDbSourceRef.current === primaryDbSource
    ) {
      return;
    }

    let cancelled = false;
    setCountriesLoading(true);
    setCountriesLoadFailed(false);

    api
      .fetchCountries(primaryDbSource)
      .then((countriesData) => {
        if (cancelled) {
          return;
        }

        setAllCountries(countriesData);
        countriesDbSourceRef.current = primaryDbSource;
      })
      .catch((error: unknown) => {
        console.error("Error fetching countries", error);

        if (cancelled) {
          return;
        }

        setCountriesLoadFailed(true);
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setCountriesLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTabId, primaryDbSource]);

  useEffect(() => {
    if (
      activeTabId !== "releaseUpsertForm" ||
      addReleaseReferenceDataDbSourceRef.current === primaryDbSource
    ) {
      return;
    }

    let cancelled = false;
    setAddReleaseReferenceDataLoading(true);
    setAddReleaseReferenceDataLoadFailed(false);

    Promise.all([
      api.fetchReleasesFormats(primaryDbSource),
      api.fetchLabels(primaryDbSource),
    ])
      .then(([formatsData, labelsData]) => {
        if (cancelled) {
          return;
        }

        setAllFormats(formatsData);
        setLabels(labelsData);
        addReleaseReferenceDataDbSourceRef.current = primaryDbSource;
      })
      .catch((error: unknown) => {
        console.error("Error fetching release formats or labels", error);

        if (cancelled) {
          return;
        }

        setAddReleaseReferenceDataLoadFailed(true);
      })
      .finally(() => {
        if (cancelled) {
          return;
        }

        setAddReleaseReferenceDataLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeTabId, primaryDbSource]);

  const handleShowFullEntryWindow = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete("releaseId");
    url.searchParams.delete("specialArtist");
    window.history.replaceState(null, "", url.toString());
    setFocusedReleaseId(null);
    setSpecialArtistId(null);

    setActiveTab(entryTabInitialState("releases"));
  };

  const entryReleasesPanel = (
    <EntryReleases
      entry={entry}
      primaryDbSource={primaryDbSource}
      allCountries={allCountries}
      countriesLoading={countriesLoading}
      countriesLoadFailed={countriesLoadFailed}
      focusedReleaseId={focusedReleaseId}
      specialArtistId={specialArtistId}
      onShowFullEntryWindow={handleShowFullEntryWindow}
      latestAddedReleaseId={latestAddedReleaseId}
      latestUpdatedReleaseId={latestUpdatedReleaseId}
      latestCreateNotifications={latestCreateReleaseNotifications}
      latestCreatedErrors={latestCreateReleaseErrors}
      latestUpdateNotifications={latestUpdateReleaseNotifications}
      latestUpdatedErrors={latestUpdateReleaseErrors}
      onUseReleaseAsBlueprint={handleUseReleaseAsBlueprint}
      onEditRelease={handleEditRelease}
      onDismissCreateNotifications={() =>
        setLatestCreateReleaseNotifications([])
      }
      onDismissCreatedErrors={() => setLatestCreateReleaseErrors([])}
      onDismissUpdateNotifications={() =>
        setLatestUpdateReleaseNotifications([])
      }
      onDismissUpdatedErrors={() => setLatestUpdateReleaseErrors([])}
    />
  );

  return (
    <div>
      <h1>{entry.mainName}</h1>

      <EntryArtists artists={entry.artists} primaryDbSource={primaryDbSource} />
      <EntryDetailsPanel entry={entry} primaryDbSource={primaryDbSource} />

      {isRestrictedReleasesView ? (
        entryReleasesPanel
      ) : (
        <Tabs
          ariaLabel="Releases, add release, and edit entry"
          activeTab={activeTabId}
          onTabChange={handleTabChange}
          tabs={[
            {
              id: "releases",
              tabId: RELEASES_TAB_ID,
              panelId: RELEASES_PANEL_ID,
              label: "Releases in collection",
              children: entryReleasesPanel,
            },
            {
              id: "releaseUpsertForm",
              tabId: ADD_RELEASE_TAB_ID,
              panelId: ADD_RELEASE_PANEL_ID,
              label: isUpsertReleaseFormUpdateMode
                ? "Edit release"
                : "Add new release",
              children: (
                <UpsertReleaseForm
                  entry={sanitizedEntry}
                  primaryDbSource={primaryDbSource}
                  dbSources={upsertReleaseFormDbSources}
                  setDbSources={setUpsertReleaseFormDbSources}
                  tags={tags}
                  allFormats={allFormats}
                  labels={labels}
                  allCountries={allCountries}
                  referenceDataLoading={
                    addReleaseReferenceDataLoading ||
                    tagsLoading ||
                    countriesLoading
                  }
                  referenceDataLoadFailed={
                    addReleaseReferenceDataLoadFailed ||
                    tagsLoadFailed ||
                    countriesLoadFailed
                  }
                  persistedFormState={upsertReleaseFormStateRef.current}
                  setPersistedFormState={setUpsertReleaseFormStateRef}
                  setAddReleaseMode={() => handleTabChange("releaseUpsertForm")}
                  onUseReleaseAsBlueprint={handleUseReleaseAsBlueprint}
                  tabData={
                    isUpsertReleaseFormUpdateMode
                      ? {
                          ...upsertReleaseFormTabData,
                          onReleaseUpdated: handleReleaseUpdated,
                        }
                      : {
                          ...(upsertReleaseFormTabData ??
                            upsertReleaseFormTabInitialStateDate),
                          onReleaseCreated: handleReleaseCreated,
                        }
                  }
                />
              ),
            },
            {
              id: "editEntry",
              tabId: EDIT_ENTRY_TAB_ID,
              panelId: EDIT_ENTRY_PANEL_ID,
              label: "Edit entry",
              children: (
                <>
                  <FeedbackSection
                    notificationsId={EDIT_ENTRY_UPDATE_NOTIFICATIONS_ID}
                    errorsId={EDIT_ENTRY_UPDATE_ERRORS_ID}
                    notifications={latestUpdateEntryFeedback.notifications}
                    errors={latestUpdateEntryFeedback.errors}
                  />
                  <UpsertEntryForm
                    mode="update"
                    entry={sanitizedEntry}
                    primaryDbSource={primaryDbSource}
                    tags={tags}
                    api={{
                      fetchEntryTypes: api.fetchEntryTypes,
                      queryArtists: api.queryArtists,
                      getArtistById: api.getArtistById,
                      openNewArtistWindow: api.openNewArtistWindow,
                      getEntryReleaseTagIds: api.getEntryReleaseTagIds,
                      updateMusicalEntry: api.updateMusicalEntry,
                    }}
                    tagsLoading={tagsLoading}
                    tagsLoadFailed={tagsLoadFailed}
                    restoredState={editEntryDraftRef.current}
                    onPersistState={(state) => {
                      editEntryDraftRef.current = state;
                    }}
                    onEntrySaved={handleEntryUpdated}
                  />
                </>
              ),
            },
          ]}
        />
      )}
    </div>
  );
};

export default Entry;
