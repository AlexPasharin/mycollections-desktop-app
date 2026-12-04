import type { FC } from "react";

import api from "../../api";

import FilteredByInputQuery from "@/app/components/FilteredByInputQuery";
import type { DbSource } from "@/db/db-source";
import useFetch from "@/hooks/useFetch";
import { matchesTrimmedCaseInsensitiveSubstring } from "@/utils/common";

type AllMoviesListProps = {
  primaryDbSource: DbSource;
};

const AllMoviesList: FC<AllMoviesListProps> = ({ primaryDbSource }) => {
  const {
    data: movies,
    error,
    isLoading,
  } = useFetch(api.fetchMovies, [primaryDbSource], {
    errorMessage: "Error fetching movies",
  });

  if (isLoading) {
    return <p>Loading movies...</p>;
  }

  if (error) {
    return (
      <p role="alert">
        Loading failed:{" "}
        {error instanceof Error ? error.message : "Could not load movies"}
      </p>
    );
  }

  if (!movies || movies.length === 0) {
    return <p>No movies found.</p>;
  }

  return (
    <FilteredByInputQuery
      key={primaryDbSource}
      items={movies}
      matchesFilter={({ name }, trimmedQuery) =>
        matchesTrimmedCaseInsensitiveSubstring(name, trimmedQuery)
      }
      inputId="movies-name-filter"
      inputLabel="Find movie"
      noMatchesMessage="No movies match your filter."
    >
      {(filteredMovies) => (
        <ol className="flex flex-col gap-2 p-4">
          {filteredMovies.map(({ movieId, name }) => (
            <li key={movieId} className="font-semibold">
              {name}
            </li>
          ))}
        </ol>
      )}
    </FilteredByInputQuery>
  );
};

export default AllMoviesList;
