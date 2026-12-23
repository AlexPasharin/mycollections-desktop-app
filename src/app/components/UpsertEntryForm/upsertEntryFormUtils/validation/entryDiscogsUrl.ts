import type {
  UpsertEntryDiscogsUrlRow,
  UpsertEntryFormDraft,
  ValidatedUpsertEntryFormDraft,
} from "../formValues";

import type { FormFeedbackMessages, FormValidationFn } from "@/types/form";

export const validateEntryDiscogsUrls: FormValidationFn<
  UpsertEntryFormDraft,
  ValidatedUpsertEntryFormDraft,
  "discogsUrls"
> = (state) => {
  const errors: FormFeedbackMessages = [];
  const notifications: FormFeedbackMessages = [];
  const seenUrls = new Map<string, string[]>();
  const normalizedRows: UpsertEntryDiscogsUrlRow[] = [];

  for (const row of state.discogsUrls.value) {
    const { id } = row;
    const url = row.url.trim();

    normalizedRows.push({ ...row, url });

    if (url === "") {
      errors.push({ message: "Discogs URL cannot be empty.", sources: [id] });

      continue;
    }

    if (url !== row.url) {
      notifications.push({
        message: "Note: value has been trimmed",
        sources: [id],
      });
    }

    if (entryDiscogsUrlPattern.test(url)) {
      seenUrls.set(url, [...(seenUrls.get(url) ?? []), id]);
    } else {
      errors.push({ message: INVALID_URL_MESSAGE, sources: [id] });
    }
  }

  for (const [url, sources] of seenUrls.entries()) {
    if (sources.length > 1) {
      errors.push({ message: `Duplicate Discogs URL "${url}".`, sources });
    }
  }

  if (errors.length > 0) {
    return { value: normalizedRows, errors, notifications };
  }

  return { validatedValue: normalizedRows, notifications };
};

const entryDiscogsUrlPattern =
  /^https:\/\/www\.discogs\.com\/(master|release)\/\d+-[^,\s]+$/;

const INVALID_URL_MESSAGE =
  "Discogs URL must be of the form https://www.discogs.com/(master or release)/<numerical id>-<arbitrary text>";
