import { type FC } from "react";

export type ArtistsAttributionItem = {
  artistId: string;
  artistName: string;
  isMainArtist?: boolean | null | undefined;
  artistSortKey: string;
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

  const mainArtists = artists
    .filter((artist) => artist.isMainArtist)
    .sort((a, b) => a.artistSortKey.localeCompare(b.artistSortKey));
  const otherArtists = artists
    .filter((artist) => !artist.isMainArtist)
    .sort((a, b) => a.artistSortKey.localeCompare(b.artistSortKey));

  const hasMainArtists = mainArtists.length > 0;

  return (
    <div className="mb-2 text-[0.95em]">
      <span className="mb-1 inline-block font-semibold">By</span>{" "}
      {hasMainArtists && (
        <ul className="mt-0 mb-2 list-none pl-0">
          {mainArtists.map((artist) => (
            <li key={artist.artistId}>
              <button
                type="button"
                className="m-0 cursor-pointer border-none bg-transparent p-0 text-[1.12em] leading-[1.25] font-bold tracking-[0.01em] hover:underline"
                onClick={() => onOpenArtist(artist.artistId)}
              >
                {artist.artistName}
              </button>
            </li>
          ))}
        </ul>
      )}
      {otherArtists.length > 0 && (
        <ul
          className={`list-none pl-0 ${hasMainArtists ? "mt-[0.45rem]" : "mt-0"}`}
        >
          {otherArtists.map((artist) => (
            <li key={`${artist.artistId}-${artist.artistName}`}>
              {hasMainArtists && `also featuring: `}
              <button
                type="button"
                className="m-0 cursor-pointer border-none bg-transparent p-0 text-[length:inherit] hover:underline"
                onClick={() => onOpenArtist(artist.artistId)}
              >
                {artist.artistName}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
};

export default ArtistsAttribution;
