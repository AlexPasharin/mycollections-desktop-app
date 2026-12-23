import type { FC } from "react";

type EntryDiscogsUrlLinksProps = {
  discogsUrls: string[];
};

const EntryDiscogsUrlLinks: FC<EntryDiscogsUrlLinksProps> = ({
  discogsUrls,
}) => (
  <span className="inline-flex flex-col gap-1">
    {discogsUrls.map((url, index) => (
      <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">
        {url}
      </a>
    ))}
  </span>
);

export default EntryDiscogsUrlLinks;
