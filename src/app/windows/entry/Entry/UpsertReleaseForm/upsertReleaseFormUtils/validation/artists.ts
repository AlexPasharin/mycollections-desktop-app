import type {
  UpsertReleaseFormDraft,
  ValidatedUpsertReleaseFormDraft,
} from "../formValues";

import type { FormValidationFn } from "@/types/form";
import { validateArtistAssociationRows } from "@/validation";

export const validateReleaseArtists: FormValidationFn<
  UpsertReleaseFormDraft,
  ValidatedUpsertReleaseFormDraft,
  "releaseArtists"
> = (state) => {
  const { validatedRows, errors, notifications } =
    validateArtistAssociationRows(state.releaseArtists.value);

  if (errors.length > 0) {
    return {
      value: validatedRows,
      errors,
      notifications,
    };
  }

  return {
    validatedValue: validatedRows,
    notifications,
  };
};
