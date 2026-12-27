import type { FC } from "react";

import { FormPreviewBlockField } from "@/app/components/Form/FormPreviewField";
import {
  describeArtistRow,
  sortArtistRowsForDisplay,
  type UpsertArtistRow,
} from "@/app/components/UpsertArtistsSection/upsertArtistRow";
import { orPlaceholder } from "@/utils/form";

type ArtistsPreviewProps = {
  label: string;
  rows: UpsertArtistRow[];
};

const ArtistsPreview: FC<ArtistsPreviewProps> = ({ label, rows }) => (
  <FormPreviewBlockField label={label}>
    {rows.length === 0 ? (
      <p className="whitespace-pre-wrap">{orPlaceholder(null)}</p>
    ) : (
      <ul className="mt-[0.2rem] mb-0 pl-[1.1rem]">
        {sortArtistRowsForDisplay(rows).map((row) => {
          const { artist, altName } = describeArtistRow(row);

          return (
            <li key={row.id}>
              <span className={row.isMainArtist ? "font-bold" : ""}>
                {artist}
                {altName !== null && ` (as "${altName}")`}
              </span>

              {row.isMainArtist && " (main)"}
            </li>
          );
        })}
      </ul>
    )}
  </FormPreviewBlockField>
);

export default ArtistsPreview;
