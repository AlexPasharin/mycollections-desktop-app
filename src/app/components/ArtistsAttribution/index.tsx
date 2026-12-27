import { type FC } from "react";

import { compareArtistsForDisplay } from "@/utils/artist";

type ArtistsAttributionItem = {
  artistId: string;
  artistName: string;
  isMainArtist?: boolean | null | undefined;
  sortKey: string;
};

type ArtistsAttributionProps = {
  artists: ArtistsAttributionItem[];
  onOpenArtist: (artistId: string) => void;
  emptyMessage?: string;
};

const ArtistsAttribution: FC<ArtistsAttributionProps> = ({
  artists,
  onOpenArtist,
  emptyMessage,
}) => {
  if (artists.length === 0) {
    if (emptyMessage === undefined) {
      return null;
    }

    return (
      <div className="mb-2 text-[0.95em]">
        <p className="m-0 italic">{emptyMessage}</p>
      </div>
    );
  }

  const hasMainArtists = artists.some((a) => a.isMainArtist);
  const sortedArtists = artists.sort(compareArtistsForDisplay);

  return (
    <div className="mb-2 text-[0.95em]">
      <span className="mb-1 inline-block font-semibold">By</span>{" "}
      <ul className="mt-0 mb-0 list-none pl-0">
        {sortedArtists.map((artist) => (
          <li key={artist.artistId}>
            {hasMainArtists && !artist.isMainArtist && `also featuring: `}
            <button
              type="button"
              className={`m-0 cursor-pointer border-none bg-transparent p-0 ${!artist.isMainArtist && hasMainArtists ? "text-[length:inherit]" : "text-[1.12em] leading-[1.25] font-bold tracking-[0.01em]"} hover:underline`}
              onClick={() => onOpenArtist(artist.artistId)}
            >
              {artist.artistName}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
};

export default ArtistsAttribution;
