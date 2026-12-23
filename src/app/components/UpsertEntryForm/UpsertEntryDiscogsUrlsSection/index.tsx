import type { FC } from "react";

import type { UpsertEntryDiscogsUrlRow } from "../upsertEntryFormUtils/formValues";

import ErrorMessages from "@/app/components/ErrorMessages";
import NotificationMessages from "@/app/components/NotificationMessages";
import type { FormFeedbackMessages } from "@/types/form";

type UpsertEntryDiscogsUrlsSectionProps = {
  discogsUrls: UpsertEntryDiscogsUrlRow[];
  errors: FormFeedbackMessages;
  notifications: FormFeedbackMessages;
  onChangeUrl: (rowId: string, url: string) => void;
  onAddRow: () => void;
  onRemoveRow: (rowId: string) => void;
  onFocus: (rowId: string) => void;
  onBlur: () => void;
};

const UpsertEntryDiscogsUrlsSection: FC<UpsertEntryDiscogsUrlsSectionProps> = ({
  discogsUrls,
  errors,
  notifications,
  onChangeUrl,
  onAddRow,
  onRemoveRow,
  onFocus,
  onBlur,
}) => (
  <div className="mb-[0.65rem]">
    <h2 className="mb-3 text-base leading-snug font-semibold">Discogs URLs</h2>

    <ul
      className="mb-3 flex flex-col gap-[0.55rem] p-0"
      aria-label="Discogs URLs"
    >
      {discogsUrls.map(({ id, url }, index) => {
        const rowErrors = errors.filter((error) => error.sources?.includes(id));
        const rowNotifications = notifications.filter((notification) =>
          notification.sources?.includes(id),
        );
        const inputId = `upsert-entry-discogs-url-${id}`;
        const errorId = `upsert-entry-discogs-url-error-${id}`;
        const notificationsId = `upsert-entry-discogs-url-notifications-${id}`;
        const describedBy = [
          rowErrors.length > 0 ? errorId : null,
          rowNotifications.length > 0 ? notificationsId : null,
        ]
          .filter((messageId) => messageId !== null)
          .join(" ");

        return (
          <li key={id} className="flex flex-wrap items-start gap-2">
            <label
              className="min-w-28 pt-[0.35rem] text-[0.92em] font-semibold"
              htmlFor={inputId}
            >
              URL {index + 1}
            </label>
            <input
              id={inputId}
              className="min-w-40 flex-[1_1_14rem] px-2 py-[0.35rem] text-base"
              type="text"
              placeholder="https://www.discogs.com/master/<id>-..."
              value={url}
              onChange={(e) => {
                onChangeUrl(id, e.target.value);
              }}
              onFocus={() => {
                onFocus(id);
              }}
              onBlur={onBlur}
              aria-invalid={rowErrors.length > 0}
              aria-describedby={describedBy || undefined}
              autoComplete="off"
            />
            <button
              type="button"
              className="cursor-pointer rounded-md border border-[#bcbcbc] bg-white px-[0.6rem] py-[0.35rem] text-[0.92em] text-[#333] hover:bg-[#f1f1f1]"
              onClick={() => {
                onRemoveRow(id);
              }}
            >
              Remove
            </button>
            <ErrorMessages id={errorId} messages={rowErrors} />
            <NotificationMessages
              id={notificationsId}
              messages={rowNotifications}
            />
          </li>
        );
      })}
    </ul>

    <button
      type="button"
      className="inline-block cursor-pointer border-none bg-transparent px-0 py-1 text-[0.92em] text-[#1a5fb4] underline hover:text-[#0d3d82]"
      onClick={onAddRow}
    >
      {discogsUrls.length === 0 ? "Add Discogs URL" : "Add another URL"}
    </button>
  </div>
);

export default UpsertEntryDiscogsUrlsSection;
