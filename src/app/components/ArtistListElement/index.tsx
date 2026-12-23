import type { FC } from "react";

type Artist = { name: string };

type ArtistProps = {
  artist: Artist;
  onArtistSelect: () => void;
};

const ArtistListElement: FC<ArtistProps> = ({ artist, onArtistSelect }) => {
  const { name } = artist;

  return (
    <li
      className="origin-left cursor-pointer font-semibold transition-transform duration-150 ease-in-out hover:scale-[1.03] focus-visible:scale-[1.03]"
      onClick={onArtistSelect}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onArtistSelect();
        }
      }}
      role="button"
      tabIndex={0}
    >
      {name}
    </li>
  );
};

export default ArtistListElement;
