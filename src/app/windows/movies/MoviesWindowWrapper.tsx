import { type FC, useState } from "react";

import Movies from "./Movies";

import DbSourceSelect from "@/app/components/DbSourceSelect";
import type { DbSource } from "@/db/db-source";
import { parseDbSource } from "@/db/parse-db-source";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { useSyncSearchParam } from "@/hooks/useSyncSearchParam";

const MoviesWindowWrapper: FC = () => {
  const params = new URLSearchParams(window.location.search);

  const [primaryDbSource, setPrimaryDbSource] = useState<DbSource>(
    parseDbSource(params.get("source")),
  );

  useSyncSearchParam("source", primaryDbSource);
  useDocumentTitle("Movies");

  return (
    <div>
      <header className="mb-4 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-3">
        <h1 className="m-0">Movies</h1>
        <DbSourceSelect
          id="movies-db-source"
          value={primaryDbSource}
          onChange={setPrimaryDbSource}
        />
      </header>

      <Movies primaryDbSource={primaryDbSource} />
    </div>
  );
};

export default MoviesWindowWrapper;
