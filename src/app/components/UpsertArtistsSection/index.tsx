import {
  useEffect,
  useEffectEvent,
  useState,
  type FC,
  type ReactNode,
} from "react";
import { validate as isValidUuid } from "uuid";

import {
  IDLE_ARTIST_LOOKUP,
  type ArtistLookup,
  type UpsertArtistRow,
} from "./upsertArtistRow";

import ArtistSearch from "@/app/components/ArtistSearch";
import ErrorMessages from "@/app/components/ErrorMessages";
import NotificationMessages from "@/app/components/NotificationMessages";
import type { DbSource } from "@/db/db-source";
import useFetch from "@/hooks/useFetch";
import type { GetArtistById, QueryArtist } from "@/types/artists";
import type { CreateArtistWindowParams } from "@/types/entries";
import type { FormFeedbackMessages } from "@/types/form";

type UpsertArtistsSectionRowPatch = Partial<Omit<UpsertArtistRow, "id">>;

type UpsertArtistsSectionProps = {
  heading: string;
  listAriaLabel?: string;
  idPrefix: string;

  /** Whether the first row can be removed. Defaults to true. */
  isFirstRowRemovable?: boolean;
  dbSource: DbSource;
  queryArtists: QueryArtist;
  getArtistById: GetArtistById;
  openNewArtistWindow: (params: CreateArtistWindowParams) => void;

  /** The artist whose window hosts the form, if any. It isn't linked to itself. */
  currentArtistId?: string | undefined;
  notificationsId: string;
  artists: UpsertArtistRow[];
  errors: FormFeedbackMessages;
  notifications: FormFeedbackMessages;
  onUpdateArtistRow: (
    rowId: string,
    patch: UpsertArtistsSectionRowPatch,
  ) => void;

  /** Adds an empty row and returns its id. */
  onAddRow: () => string;
  onRemoveRow: (rowId: string) => void;
  onFocus: (rowId: string, field: string) => void;
  onBlur: () => void;
};

const linkButtonClassName =
  "cursor-pointer border-none bg-transparent px-0 py-1 text-[0.92em] text-[#1a5fb4] underline hover:text-[#0d3d82]";

const ctaClassName =
  "cursor-pointer rounded-md border border-[#bcbcbc] bg-white px-[0.9rem] py-[0.35rem] font-medium text-[#333] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1a5fb4] hover:enabled:border-[#9a9a9a] hover:enabled:bg-[#f1f1f1] aria-expanded:border-[#1a5fb4] aria-expanded:bg-[#e8f0fb] disabled:cursor-not-allowed disabled:opacity-50";

const UpsertArtistsSection: FC<UpsertArtistsSectionProps> = ({
  heading,
  listAriaLabel = heading,
  idPrefix,
  isFirstRowRemovable = true,
  dbSource,
  queryArtists,
  getArtistById,
  openNewArtistWindow,
  currentArtistId,
  notificationsId,
  artists,
  errors,
  notifications,
  onUpdateArtistRow,
  onAddRow,
  onRemoveRow,
  onFocus,
  onBlur,
}) => {
  // The row added via the "Add artist" CTA gets its search focused.
  const [focusSearchRowId, setFocusSearchRowId] = useState<string | null>(null);

  return (
    <div className="mt-0 mb-[0.65rem]">
      <h2 className="mb-3 text-base leading-snug font-semibold">{heading}</h2>

      {artists.length > 0 && (
        <ul
          className="mb-3 flex list-none flex-col gap-[0.65rem] p-0"
          aria-label={listAriaLabel}
        >
          {artists.map((row, index) => (
            <UpsertArtistRowItem
              key={row.id}
              row={row}
              index={index}
              isRemovable={isFirstRowRemovable || index > 0}
              autoFocusSearch={row.id === focusSearchRowId}
              idPrefix={idPrefix}
              dbSource={dbSource}
              queryArtists={queryArtists}
              getArtistById={getArtistById}
              openNewArtistWindow={openNewArtistWindow}
              currentArtistId={currentArtistId}
              errors={errors}
              onUpdateArtistRow={onUpdateArtistRow}
              onRemoveRow={onRemoveRow}
              onFocus={onFocus}
              onBlur={onBlur}
            />
          ))}
        </ul>
      )}

      <NotificationMessages id={notificationsId} messages={notifications} />

      <button
        type="button"
        className={linkButtonClassName}
        onClick={() => {
          setFocusSearchRowId(onAddRow());
        }}
      >
        Add artist
      </button>
    </div>
  );
};

export default UpsertArtistsSection;

type RowPanel = "search" | "paste" | "altName";

type UpsertArtistRowItemProps = Pick<
  UpsertArtistsSectionProps,
  | "idPrefix"
  | "dbSource"
  | "queryArtists"
  | "getArtistById"
  | "openNewArtistWindow"
  | "currentArtistId"
  | "errors"
  | "onUpdateArtistRow"
  | "onRemoveRow"
  | "onFocus"
  | "onBlur"
> & {
  row: UpsertArtistRow;
  index: number;
  isRemovable: boolean;
  autoFocusSearch: boolean;
};

const UpsertArtistRowItem: FC<UpsertArtistRowItemProps> = ({
  row,
  index,
  isRemovable,
  autoFocusSearch,
  idPrefix,
  dbSource,
  queryArtists,
  getArtistById,
  openNewArtistWindow,
  currentArtistId,
  errors,
  onUpdateArtistRow,
  onRemoveRow,
  onFocus,
  onBlur,
}) => {
  // Empty rows start with the search open so no extra click is needed.
  const [openPanel, setOpenPanel] = useState<RowPanel | null>(
    row.artistId === "" ? "search" : null,
  );

  useArtistLookup({
    row,
    dbSource,
    getArtistById,
    onUpdateArtistRow,
    onArtistFound: () => {
      setOpenPanel(null);
    },
  });

  const { lookup } = row;

  // Panels can't be switched while the artist is being fetched, so a late
  // result never lands on a different panel than the one that triggered it.
  const isLookupLoading = lookup.status === "loading";
  const validationErrors = errors.filter((error) =>
    error.sources?.includes(row.id),
  );

  // A failed lookup is reported right away in the same place (and wording) as
  // the validation error that follows it, so the message never moves.
  const rowErrors =
    validationErrors.length > 0 ? validationErrors : lookupErrors(lookup);
  const hasErrors = rowErrors.length > 0;
  const errorId = `${idPrefix}-error-${row.id}`;
  const artistIdInputId = `${idPrefix}-id-${row.id}`;
  const mainCheckboxId = `${idPrefix}-main-${row.id}`;
  const removeAriaLabel = `Remove artist ${index + 1}`;

  const togglePanel = (panel: RowPanel) => {
    setOpenPanel((current) => (current === panel ? null : panel));
  };

  const setArtistId = (artistId: string) => {
    onUpdateArtistRow(row.id, {
      artistId,
      entryArtistAltNameId: "",
      lookup: IDLE_ARTIST_LOOKUP,
    });
  };

  return (
    <li className="relative flex list-none flex-col gap-[0.55rem] rounded-lg border border-black/15 bg-[#fafafa] py-2.5 pr-9 pl-3">
      {isRemovable && (
        <button
          type="button"
          className="absolute top-1.5 right-2 cursor-pointer border-none bg-transparent p-1 text-lg leading-none font-bold text-red-600 hover:text-red-800"
          aria-label={removeAriaLabel}
          title="Remove artist"
          onClick={() => {
            onRemoveRow(row.id);
          }}
        >
          ✕
        </button>
      )}

      <ArtistSummary
        lookup={lookup}
        altNameId={row.entryArtistAltNameId}
        onOpenArtist={
          row.artistId.trim() === currentArtistId
            ? undefined
            : () => {
                openNewArtistWindow({
                  artistId: row.artistId.trim(),
                  source: dbSource,
                });
              }
        }
        isMainArtist={row.isMainArtist}
        mainCheckboxId={mainCheckboxId}
        errorId={hasErrors ? errorId : undefined}
        onMainArtistChange={(isMainArtist) => {
          onUpdateArtistRow(row.id, { isMainArtist });
        }}
        onBlur={onBlur}
      />

      <div className="flex flex-wrap gap-2">
        <PanelCta
          panel="search"
          openPanel={openPanel}
          isDisabled={isLookupLoading}
          onToggle={togglePanel}
        >
          Search artist
        </PanelCta>
        <PanelCta
          panel="paste"
          openPanel={openPanel}
          isDisabled={isLookupLoading}
          onToggle={togglePanel}
        >
          Paste artist ID
        </PanelCta>
        {lookup.status === "found" && lookup.altNames.length > 0 && (
          <PanelCta
            panel="altName"
            openPanel={openPanel}
            isDisabled={isLookupLoading}
            onToggle={togglePanel}
          >
            {row.entryArtistAltNameId === ""
              ? "Add alt name"
              : "Change alt name"}
          </PanelCta>
        )}
      </div>

      {openPanel === "search" && (
        <ArtistSearch
          autoFocus={autoFocusSearch}
          dbSource={dbSource}
          queryArtists={queryArtists}
          onSelect={({ artistId, altNameId }) => {
            onFocus(row.id, "artistId");
            onUpdateArtistRow(row.id, {
              artistId,
              entryArtistAltNameId: altNameId ?? "",
              lookup: IDLE_ARTIST_LOOKUP,
            });
            setOpenPanel(null);
          }}
        />
      )}

      {openPanel === "paste" && (
        <div className="flex flex-wrap items-center gap-2">
          <label
            className="text-[0.92em] font-semibold"
            htmlFor={artistIdInputId}
          >
            Artist ID
          </label>
          <input
            id={artistIdInputId}
            className="px-2 py-[0.35rem] text-base"
            type="text"
            size={38}
            autoFocus
            value={row.artistId}
            placeholder="Artist ID"
            onChange={(e) => {
              setArtistId(e.target.value);
            }}
            onFocus={() => {
              onFocus(row.id, "artistId");
            }}
            onBlur={onBlur}
            autoComplete="off"
            spellCheck={false}
            aria-invalid={hasErrors}
            aria-describedby={hasErrors ? errorId : undefined}
          />
        </div>
      )}

      {openPanel === "altName" && lookup.status === "found" && (
        <AltNamePicker
          altNames={lookup.altNames}
          selectedNameId={row.entryArtistAltNameId}
          onSelect={(nameId) => {
            onFocus(row.id, "entryArtistAltNameId");
            onUpdateArtistRow(row.id, { entryArtistAltNameId: nameId });
            setOpenPanel(null);
          }}
        />
      )}

      {hasErrors && <ErrorMessages id={errorId} messages={rowErrors} />}
    </li>
  );
};

type PanelCtaProps = {
  panel: RowPanel;
  openPanel: RowPanel | null;
  isDisabled: boolean;
  onToggle: (panel: RowPanel) => void;
  children: ReactNode;
};

const PanelCta: FC<PanelCtaProps> = ({
  panel,
  openPanel,
  isDisabled,
  onToggle,
  children,
}) => (
  <button
    type="button"
    className={ctaClassName}
    disabled={isDisabled}
    aria-expanded={openPanel === panel}
    onClick={() => {
      onToggle(panel);
    }}
  >
    {children}
  </button>
);

type ArtistSummaryProps = {
  lookup: ArtistLookup;
  altNameId: string;

  /** Opens the artist window; not provided for the artist of the current window. */
  onOpenArtist: (() => void) | undefined;
  isMainArtist: boolean;
  mainCheckboxId: string;

  /** Id of the row's error messages, when there are any. */
  errorId: string | undefined;
  onMainArtistChange: (isMainArtist: boolean) => void;
  onBlur: () => void;
};

const ArtistSummary: FC<ArtistSummaryProps> = ({
  lookup,
  altNameId,
  onOpenArtist,
  isMainArtist,
  mainCheckboxId,
  errorId,
  onMainArtistChange,
  onBlur,
}) => {
  const { status } = lookup;

  if (status === "loading") {
    return (
      <div className="flex items-center gap-2 text-[0.92em]">
        <span
          role="status"
          aria-label="Loading artist"
          className="inline-block size-4 animate-spin rounded-full border-2 border-[#bcbcbc] border-t-[#1a5fb4]"
        />
        Loading artist…
      </div>
    );
  }

  if (status === "found") {
    const { name, altNames } = lookup;
    const altName = altNames.find(({ nameId }) => nameId === altNameId);

    return (
      <div className="flex flex-col gap-0.5">
        <div className="flex flex-wrap items-center gap-3">
          {onOpenArtist ? (
            <button
              type="button"
              className="m-0 cursor-pointer border-none bg-transparent p-0 text-left [font-family:inherit] [font-size:inherit] font-semibold text-inherit hover:underline"
              onClick={onOpenArtist}
            >
              {name}
            </button>
          ) : (
            <span className="font-semibold">{name}</span>
          )}
          <div className="flex items-center gap-1">
            <input
              id={mainCheckboxId}
              type="checkbox"
              checked={isMainArtist}
              onChange={(e) => {
                onMainArtistChange(e.target.checked);
              }}
              onBlur={onBlur}
              aria-invalid={errorId !== undefined}
              aria-describedby={errorId}
            />
            <label
              className="text-[0.92em] font-semibold"
              htmlFor={mainCheckboxId}
            >
              Main
            </label>
          </div>
        </div>
        {altName && (
          <div className="text-[0.92em]">Alt name: {altName.name}</div>
        )}
      </div>
    );
  }

  // Nothing to show for "idle"; failed lookups are shown as errors at the
  // bottom of the row.
  return null;
};

type AltNamePickerProps = {
  altNames: { nameId: string; name: string }[];
  selectedNameId: string;
  onSelect: (nameId: string) => void;
};

const AltNamePicker: FC<AltNamePickerProps> = ({
  altNames,
  selectedNameId,
  onSelect,
}) => (
  <ul className="m-0 flex list-none flex-col gap-1 p-0" aria-label="Alt names">
    {[{ nameId: "", name: "No alt name" }, ...altNames].map(
      ({ nameId, name }) => (
        <li key={nameId || "none"}>
          <button
            type="button"
            className={`${linkButtonClassName} ${nameId === selectedNameId ? "font-semibold" : ""}`}
            aria-pressed={nameId === selectedNameId}
            onClick={() => {
              onSelect(nameId);
            }}
          >
            {name}
          </button>
        </li>
      ),
    )}
  </ul>
);

type UseArtistLookupParams = Pick<
  UpsertArtistRowItemProps,
  "row" | "dbSource" | "getArtistById" | "onUpdateArtistRow"
> & {
  onArtistFound: () => void;
};

/** Keeps `row.lookup` in sync with the row's artist ID. */
const useArtistLookup = ({
  row,
  dbSource,
  getArtistById,
  onUpdateArtistRow,
  onArtistFound,
}: UseArtistLookupParams) => {
  const rowId = row.id;
  const artistId = row.artistId.trim();
  const hasValidId = isValidUuid(artistId);

  const setLookup = (lookup: ArtistLookup) => {
    onUpdateArtistRow(rowId, { lookup });
  };

  useFetch(getArtistById, [artistId, dbSource], {
    skip: !hasValidId,
    errorMessage: `Error getting artist by id "${artistId}"`,

    // Set in the same effect that starts the fetch, so it can never be applied
    // after the fetch's own result.
    onStart: () => {
      setLookup({ status: "loading" });
    },
    onSuccess: (artist) => {
      if (!artist) {
        setLookup({ status: "notFound" });

        return;
      }

      setLookup({
        status: "found",
        name: artist.name,
        sortKey: artist.nameForSorting ?? artist.name,
        altNames: artist.altNames,
      });
      onArtistFound();
    },
    onError: () => {
      setLookup({ status: "error" });
    },
  });

  const resetLookup = useEffectEvent(() => {
    if (row.lookup.status !== "idle") {
      setLookup(IDLE_ARTIST_LOOKUP);
    }
  });

  useEffect(() => {
    if (!hasValidId) {
      resetLookup();
    }
  }, [hasValidId]);
};

const lookupErrors = (lookup: ArtistLookup): FormFeedbackMessages => {
  if (lookup.status === "notFound") {
    return [{ message: "Artist not found." }];
  }

  if (lookup.status === "error") {
    return [{ message: "Could not verify the artist." }];
  }

  return [];
};
