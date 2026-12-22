import type { FC } from "react";

type EntryDiscogsUrlLinksProps = {
  discogsUrl: string;
};

const EntryDiscogsUrlLinks: FC<EntryDiscogsUrlLinksProps> = ({
  discogsUrl,
}) => {
  const urls = discogsUrl.split(",");

  return (
    <span className="inline-flex flex-col">
      {urls.map((url, index) => (
        <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">
          {url}
        </a>
      ))}
    </span>
  );
};

export default EntryDiscogsUrlLinks;
