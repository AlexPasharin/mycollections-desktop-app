import { useId, useState, type FC } from "react";

import ArtistListElement from "@/app/components/ArtistListElement";
import ErrorMessages from "@/app/components/ErrorMessages";
import type { DbSource } from "@/db/db-source";
import { useDebouncedValue } from "@/hooks/useDebouncedValue";
import useFetch from "@/hooks/useFetch";
import type {
  ArtistQueryResult,
  QueriedArtist,
  QueryArtist,
} from "@/types/artists";

/** Wait this long after the last keystroke before calling the API. */
const SEARCH_DEBOUNCE_MS = 400;

type ArtistSearchProps = {
  dbSource: DbSource;
  queryArtists: QueryArtist;
  onSelect: (artist: QueriedArtist) => void;
  autoFocus?: boolean;
};

const ArtistSearch: FC<ArtistSearchProps> = ({
  dbSource,
  queryArtists,
  onSelect,
  autoFocus,
}) => {
  const errorId = useId();
  const [inputValue, setInputValue] = useState("");

  const [debouncedQuery, isDebouncing] = useDebouncedValue(
    inputValue,
    SEARCH_DEBOUNCE_MS,
  );

  const {
    data: artists,
    isLoading: isSearching,
    error: errorFetchingArtists,
  } = useFetch(queryArtists, [debouncedQuery, dbSource], {
    skip: !debouncedQuery,
    errorMessage: `Error getting artists by query "${debouncedQuery}"`,
  });

  return (
    // Styles are set explicitly so the look doesn't depend on the parent
    // (e.g. inherited `list-style`, `font-size` or flex stretching).
    <div className="flex flex-col items-start gap-4 text-base font-normal text-primary">
      <input
        value={inputValue}
        onChange={(e) => {
          setInputValue(e.target.value);
        }}
        onKeyDown={(e) => {
          // Don't submit a surrounding form when pressing Enter.
          if (e.key === "Enter") {
            e.preventDefault();
          }
        }}
        placeholder="Filter by artist's name…"
        autoFocus={autoFocus}
        className="w-72 max-w-full"
      />

      {isDebouncing || isSearching ? (
        <div>Loading...</div>
      ) : errorFetchingArtists ? (
        <div>
          <ErrorMessages
            id={errorId}
            messages={[{ message: "Error fetching artists" }]}
          />
        </div>
      ) : (
        <ArtistSearchResults queryResults={artists} onSelect={onSelect} />
      )}
    </div>
  );
};

export default ArtistSearch;

const ArtistSearchResults: FC<{
  queryResults: ArtistQueryResult;
  onSelect: (artist: QueriedArtist) => void;
}> = ({ queryResults, onSelect }) => {
  if (!queryResults) {
    return null;
  }

  const { directMatches, fuzzyMatches } = queryResults;

  return (
    <>
      <ArtistSearchList artists={directMatches} onSelect={onSelect} />
      {fuzzyMatches.length > 0 && (
        <div>
          <div>{directMatches.length ? "Or did" : "Did"} you mean?</div>
          <ArtistSearchList artists={fuzzyMatches} onSelect={onSelect} />
        </div>
      )}
    </>
  );
};

const ArtistSearchList: FC<{
  artists: QueriedArtist[];
  onSelect: (artist: QueriedArtist) => void;
}> = ({ artists, onSelect }) => {
  if (!artists.length) {
    return <div>No artists found</div>;
  }

  return (
    <ul className="m-0 list-disc pl-10">
      {artists.map((artist) => {
        const { name, artistId, altNameId } = artist;

        return (
          <ArtistListElement
            key={altNameId ? `${artistId}-${altNameId}` : artistId}
            artist={{ name }}
            onArtistSelect={() => {
              onSelect(artist);
            }}
          />
        );
      })}
    </ul>
  );
};
