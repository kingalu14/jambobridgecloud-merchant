import { apiFetch } from "../api/client";

type CompanyProfileCompletion = {
  businessPhone?: string | null;
  profile?: string | null;
  brandDescription?: string | null;
};

function hasContent(value: string | null | undefined) {
  return Boolean(
    value?.replace(/<[^>]*>/g, "").replace(/&nbsp;/gi, " ").trim(),
  );
}

export async function getMissingPublishProfileFields() {
  const response = await apiFetch.get<CompanyProfileCompletion>(
    "/companies/me/profile",
    { withCredentials: true },
  );
  const company = response.data;
  return [
    !company.businessPhone?.trim() && "business phone",
    !hasContent(company.profile) && "company profile",
    !hasContent(company.brandDescription) && "brand description",
  ].filter((field): field is string => Boolean(field));
}
