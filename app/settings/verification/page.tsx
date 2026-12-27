"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useDropzone } from "react-dropzone";
import { apiFetch } from "../../api/client";

type Company = {
  id: string;
  supplierCountry: string | null;
  supplierType: string | null;
};

type Verification = {
  id: string;
  status: string;
  countryCode: string;
  businessInformation: Record<string, unknown> | null;
  representativeInfo: Record<string, unknown> | null;
  ownershipInformation: Record<string, unknown> | null;
  documents: Array<{
    id: string;
    documentType: string;
    status: string;
    currentVersionId: string | null;
    rejectionReason: string | null;
    scanStatus?: string;
  }>;
  reviews?: Array<{ reason: string | null; createdAt: string }>;
  privacyAcknowledged?: boolean;
};

type Requirement = {
  documentType: string;
  displayName: string;
  applicability: "REQUIRED" | "OPTIONAL" | "CONDITIONAL" | "NOT_APPLICABLE";
};

type Notice = {
  id: string;
  language: string;
  version: string;
  contentReference: string;
};

type FormData = {
  businessInformation: {
    registeredBusinessName: string;
    tradingName: string;
    registrationNumber: string;
    taxNumber: string;
    registeredAddress: string;
  };
  representativeInfo: {
    fullName: string;
    position: string;
    relationship: string;
    contactEmail: string;
  };
  ownershipInformation: { ownershipDeclaration: string };
};

type DocumentUploadState = {
  fileName: string;
  fileSize: number;
  status: "uploading" | "processing" | "success" | "error";
  progress: number | null;
  scanStatus?: string;
  message?: string;
};

const MAX_DOCUMENT_BYTES = 10 * 1024 * 1024;
const ACCEPTED_DOCUMENT_TYPES = {
  "application/pdf": [".pdf"],
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
};

const blankForm: FormData = {
  businessInformation: {
    registeredBusinessName: "",
    tradingName: "",
    registrationNumber: "",
    taxNumber: "",
    registeredAddress: "",
  },
  representativeInfo: {
    fullName: "",
    position: "",
    relationship: "",
    contactEmail: "",
  },
  ownershipInformation: { ownershipDeclaration: "" },
};

function countryCode(country: string | null | undefined) {
  const value = country
    ?.normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .trim()
    .toUpperCase();
  if (value === "TZ" || value === "TANZANIA") return "TZ";
  if (value === "TR" || value === "TURKEY" || value === "TURKIYE") return "TR";
  return "";
}

function objectValue(value: unknown): Record<string, string> {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  return Object.fromEntries(
    Object.entries(value).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
}

function businessInformationValue(
  value: unknown,
): FormData["businessInformation"] {
  const business = objectValue(value);
  return {
    registeredBusinessName: business.registeredBusinessName ?? "",
    tradingName: business.tradingName ?? "",
    registrationNumber: business.registrationNumber ?? "",
    taxNumber: business.taxNumber ?? "",
    registeredAddress: business.registeredAddress ?? "",
  };
}

function formatFileSize(bytes: number) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function scanGuidance(scanStatus: string | undefined) {
  switch (scanStatus) {
    case "CLEAN":
      return "Security scan passed. Your document is waiting for an administrator to review it.";
    case "INFECTED":
      return "A security threat was detected. This file is blocked; upload a clean replacement.";
    case "FAILED":
      return "The security scan failed, so this document remains quarantined. Try replacing it or contact support.";
    case "SCANNING":
      return "The security scan is in progress. The document remains quarantined until it passes.";
    case "PENDING":
    default:
      return "The security scan is pending. The document remains quarantined until it passes.";
  }
}

function DocumentDropzone({
  documentType,
  disabled,
  onSelect,
}: {
  documentType: string;
  disabled: boolean;
  onSelect: (file: File) => void;
}) {
  const [validationError, setValidationError] = useState("");
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: ACCEPTED_DOCUMENT_TYPES,
    maxFiles: 1,
    maxSize: MAX_DOCUMENT_BYTES,
    multiple: false,
    disabled,
    onDropAccepted: ([file]) => {
      setValidationError("");
      if (file) onSelect(file);
    },
    onDropRejected: (rejections) => {
      const errors = rejections.flatMap(({ errors: fileErrors }) =>
        fileErrors.map((fileError) => {
          if (fileError.code === "file-too-large") {
            return "File exceeds the 10 MB limit.";
          }
          if (fileError.code === "file-invalid-type") {
            return "Choose a PDF, JPEG, or PNG file.";
          }
          if (fileError.code === "too-many-files") {
            return "Upload one document at a time.";
          }
          return fileError.message;
        }),
      );
      setValidationError(errors.join(" "));
    },
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps({
          "aria-label": `Upload ${documentType} document`,
          className: `cursor-pointer rounded-lg border-2 border-dashed px-4 py-5 text-center transition ${
            disabled
              ? "cursor-not-allowed border-slate-200 bg-slate-50 opacity-60"
              : isDragActive
                ? "border-teal-600 bg-teal-50"
                : "border-slate-300 bg-slate-50 hover:border-teal-500 hover:bg-teal-50/50"
          }`,
        })}
      >
        <input {...getInputProps()} />
        <p className="text-sm font-medium text-slate-700">
          {isDragActive
            ? "Drop the document to upload"
            : "Drag and drop a document here, or click to browse"}
        </p>
        <p className="mt-1 text-xs text-slate-500">
          PDF, JPEG, or PNG · Maximum 10 MB
        </p>
      </div>
      {validationError && (
        <p className="mt-2 text-xs text-red-700" role="alert">
          {validationError}
        </p>
      )}
    </div>
  );
}

function errorText(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const message = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error
    ? error.message
    : "The request could not be completed.";
}

export default function BusinessVerificationPage() {
  const [company, setCompany] = useState<Company | null>(null);
  const [verification, setVerification] = useState<Verification | null>(null);
  const [requirements, setRequirements] = useState<Requirement[]>([]);
  const [notice, setNotice] = useState<Notice | null>(null);
  const [form, setForm] = useState<FormData>(blankForm);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [documentUploads, setDocumentUploads] = useState<
    Record<string, DocumentUploadState>
  >({});
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const companyResponse = await apiFetch.get("/companies/me/profile");
        const profile = companyResponse.data as Company;
        if (!active) return;
        setCompany(profile);
        const result = await apiFetch.get(
          `/businesses/${encodeURIComponent(profile.id)}/verification`,
        );
        if (!active) return;
        const current = result.data.verification as Verification | null;
        setVerification(current);
        const code =
          current?.countryCode || countryCode(profile.supplierCountry);
        if (current) {
          setForm({
            businessInformation: businessInformationValue(
              current.businessInformation,
            ),
            representativeInfo: {
              ...blankForm.representativeInfo,
              ...objectValue(current.representativeInfo),
            },
            ownershipInformation: {
              ...blankForm.ownershipInformation,
              ...objectValue(current.ownershipInformation),
            },
          });
          setAcknowledged(Boolean(current.privacyAcknowledged));
        }
        if (code) {
          const businessType = profile.supplierType || "ALL";
          const [requirementResponse, noticeResponse] = await Promise.all([
            apiFetch.get("/verification-requirements", {
              params: { countryCode: code, businessType },
            }),
            apiFetch.get("/compliance/privacy-notices", {
              params: { countryCode: code, language: "en" },
            }),
          ]);
          if (!active) return;
          setRequirements(requirementResponse.data);
          setNotice(noticeResponse.data[0] ?? null);
        }
      } catch (loadError) {
        if (active) setError(errorText(loadError));
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const requiredDocuments = useMemo(
    () => requirements.filter((item) => item.applicability === "REQUIRED"),
    [requirements],
  );
  const missingDocuments = requiredDocuments.filter(
    (item) =>
      !verification?.documents.some(
        (document) =>
          document.documentType === item.documentType &&
          document.currentVersionId !== null,
      ),
  );

  async function startDraft() {
    if (!company) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch.post(
        `/businesses/${encodeURIComponent(company.id)}/verification`,
      );
      const current = response.data as Verification;
      current.documents ??= [];
      setVerification(current);
      setForm({
        businessInformation: businessInformationValue(
          current.businessInformation,
        ),
        representativeInfo: {
          ...blankForm.representativeInfo,
          ...objectValue(current.representativeInfo),
        },
        ownershipInformation: {
          ...blankForm.ownershipInformation,
          ...objectValue(current.ownershipInformation),
        },
      });
      setMessage(
        "Draft created. Add the required business and representative information below.",
      );
    } catch (startError) {
      setError(errorText(startError));
    } finally {
      setSaving(false);
    }
  }

  async function saveDraft() {
    if (!verification) return;
    setSaving(true);
    setError("");
    setMessage("");
    try {
      const response = await apiFetch.patch(
        `/verifications/${verification.id}`,
        form,
      );
      setVerification((current) =>
        current ? { ...current, ...response.data } : current,
      );
      setMessage("Draft saved.");
    } catch (saveError) {
      setError(errorText(saveError));
    } finally {
      setSaving(false);
    }
  }

  async function acknowledgeNotice() {
    if (!verification || !notice) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch.post(
        `/verifications/${verification.id}/privacy-acknowledgments`,
        {
          privacyNoticeVersionId: notice.id,
        },
      );
      setAcknowledged(true);
      setMessage(
        "Privacy notice acknowledgment recorded. This is not consent.",
      );
    } catch (ackError) {
      setError(errorText(ackError));
    } finally {
      setSaving(false);
    }
  }

  async function submitApplication() {
    if (!verification) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch.post(
        `/verifications/${verification.id}/submit`,
      );
      setVerification((current) =>
        current ? { ...current, ...response.data } : current,
      );
      setMessage("Application submitted.");
    } catch (submitError) {
      setError(errorText(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function resubmitApplication() {
    if (!verification) return;
    setSaving(true);
    setError("");
    try {
      const response = await apiFetch.post(
        `/verifications/${verification.id}/resubmit`,
      );
      setVerification((current) =>
        current ? { ...current, ...response.data } : current,
      );
      setMessage("Corrections submitted for review.");
    } catch (submitError) {
      setError(errorText(submitError));
    } finally {
      setSaving(false);
    }
  }

  async function removeDocument(documentType: string) {
    if (!verification) return;
    setSaving(true);
    setError("");
    try {
      await apiFetch.delete(
        `/verifications/${verification.id}/documents`,
        {
          params: { documentType },
          withCredentials: true,
        },
      );
      setVerification((current) =>
        current
          ? {
              ...current,
              documents: current.documents.map((document) =>
                document.documentType === documentType
                  ? { ...document, currentVersionId: null }
                  : document,
              ),
            }
          : current,
      );
      setMessage("The active document was removed. Its audit history was retained.");
    } catch (removeError) {
      setError(errorText(removeError));
    } finally {
      setSaving(false);
    }
  }

  async function uploadDocument(documentType: string, file: File) {
    if (!verification) return;
    const previousVersionId = verification.documents.find(
      (document) => document.documentType === documentType,
    )?.currentVersionId;
    setError("");
    setMessage("");
    setDocumentUploads((current) => ({
      ...current,
      [documentType]: {
        fileName: file.name,
        fileSize: file.size,
        status: "uploading",
        progress: null,
      },
    }));
    try {
      const response = await apiFetch.post(
        `/verifications/${verification.id}/documents?documentType=${encodeURIComponent(documentType)}`,
        file,
        {
          headers: {
            "Content-Type": file.type,
            "X-Original-Filename": file.name,
          },
          withCredentials: true,
          onUploadProgress: (event) => {
            const progress = event.total && event.total > 0
              ? Math.min(100, Math.round((event.loaded / event.total) * 100))
              : null;
            const status =
              progress === 100 ? "processing" : "uploading";
            setDocumentUploads((current) => ({
              ...current,
              [documentType]: {
                ...current[documentType],
                fileName: file.name,
                fileSize: file.size,
                status,
                progress,
              },
            }));
          },
        },
      );
      const uploadedDocument = response.data as Verification["documents"][number];
      if (
        !uploadedDocument?.id ||
        uploadedDocument.documentType !== documentType ||
        !uploadedDocument.currentVersionId
      ) {
        throw new Error(
          "The server response did not confirm document registration.",
        );
      }
      setVerification((current) =>
        current
          ? {
              ...current,
              documents: [
                ...current.documents.filter(
                  (document) => document.documentType !== documentType,
                ),
                uploadedDocument,
              ],
            }
          : current,
      );
      setDocumentUploads((current) => ({
        ...current,
        [documentType]: {
          fileName: file.name,
          fileSize: file.size,
          status: "success",
          progress: 100,
          scanStatus: uploadedDocument.scanStatus,
        },
      }));
    } catch (uploadError) {
      let refreshError: unknown;
      if (company) {
        try {
          const latestResponse = await apiFetch.get(
            `/businesses/${encodeURIComponent(company.id)}/verification`,
          );
          const latestVerification = latestResponse.data
            .verification as Verification | null;
          if (latestVerification) {
            setVerification(latestVerification);
            const latestDocument = latestVerification.documents.find(
              (document) => document.documentType === documentType,
            );
            if (
              latestDocument?.currentVersionId &&
              latestDocument.currentVersionId !== previousVersionId
            ) {
              setDocumentUploads((current) => ({
                ...current,
                [documentType]: {
                  fileName: file.name,
                  fileSize: file.size,
                  status: "success",
                  progress: 100,
                  scanStatus: latestDocument.scanStatus,
                },
              }));
              return;
            }
          }
        } catch (verificationRefreshError) {
          refreshError = verificationRefreshError;
        }
      }
      setDocumentUploads((current) => ({
        ...current,
        [documentType]: {
          fileName: file.name,
          fileSize: file.size,
          status: "error",
          progress: null,
          message: refreshError
            ? `Could not confirm whether the server registered this document. Refresh the page before retrying. Upload error: ${errorText(uploadError)} Verification refresh error: ${errorText(refreshError)}`
            : errorText(uploadError),
        },
      }));
    }
  }

  return (
    <main className="mx-auto max-w-4xl space-y-6 p-5 md:p-8">
      <header>
        <Link href="/settings" className="text-sm font-medium text-[#278c83]">
          Settings
        </Link>
        <p className="mt-4 text-sm font-semibold uppercase tracking-wide text-[#278c83]">
          Business settings
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-800">
          Business verification
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Submit business information for manual verification by JamboBridge.
        </p>
      </header>

      {error && (
        <p
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      {message && (
        <p
          role="status"
          className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          {message}
        </p>
      )}

      {loading ? (
        <div className="h-40 animate-pulse rounded-xl bg-slate-100" />
      ) : !company ? null : (
        <>
          <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div>
                <h2 className="font-semibold text-slate-800">Current status</h2>
                <p className="mt-2 text-sm text-slate-600">
                  {verification
                    ? verification.status.replaceAll("_", " ")
                    : "NOT STARTED"}
                </p>
              </div>
              {!verification && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void startDraft()}
                  className="rounded-lg bg-[#278c83] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-60"
                >
                  {saving ? "Starting..." : "Start verification"}
                </button>
              )}
            </div>
          </section>

          {verification && (
            <>
              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Business information
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm text-slate-600">
                    Registered business name
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={200}
                      value={form.businessInformation.registeredBusinessName}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          businessInformation: {
                            ...current.businessInformation,
                            registeredBusinessName: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Trading name
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={200}
                      value={form.businessInformation.tradingName}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          businessInformation: {
                            ...current.businessInformation,
                            tradingName: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Registration number
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={100}
                      value={form.businessInformation.registrationNumber}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          businessInformation: {
                            ...current.businessInformation,
                            registrationNumber: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Tax number, if applicable
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={100}
                      value={form.businessInformation.taxNumber}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          businessInformation: {
                            ...current.businessInformation,
                            taxNumber: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600 sm:col-span-2">
                    Registered address
                    <textarea
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={500}
                      rows={3}
                      value={form.businessInformation.registeredAddress}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          businessInformation: {
                            ...current.businessInformation,
                            registeredAddress: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Authorized representative
                </h2>
                <div className="mt-4 grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-1 text-sm text-slate-600">
                    Full name
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={200}
                      value={form.representativeInfo.fullName}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          representativeInfo: {
                            ...current.representativeInfo,
                            fullName: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Position
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={100}
                      value={form.representativeInfo.position}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          representativeInfo: {
                            ...current.representativeInfo,
                            position: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Relationship to business
                    <input
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={100}
                      value={form.representativeInfo.relationship}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          representativeInfo: {
                            ...current.representativeInfo,
                            relationship: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                  <label className="grid gap-1 text-sm text-slate-600">
                    Contact email
                    <input
                      type="email"
                      className="rounded-lg border border-slate-300 px-3 py-2"
                      disabled={verification.status !== "DRAFT"}
                      maxLength={254}
                      value={form.representativeInfo.contactEmail}
                      onChange={(event) =>
                        setForm((current) => ({
                          ...current,
                          representativeInfo: {
                            ...current.representativeInfo,
                            contactEmail: event.target.value,
                          },
                        }))
                      }
                    />
                  </label>
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Ownership declaration
                </h2>
                <label className="mt-4 grid gap-1 text-sm text-slate-600">
                  Describe the beneficial ownership structure
                  <textarea
                    className="rounded-lg border border-slate-300 px-3 py-2"
                    disabled={verification.status !== "DRAFT"}
                    maxLength={2000}
                    rows={4}
                    value={form.ownershipInformation.ownershipDeclaration}
                    onChange={(event) =>
                      setForm((current) => ({
                        ...current,
                        ownershipInformation: {
                          ownershipDeclaration: event.target.value,
                        },
                      }))
                    }
                  />
                </label>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Document checklist
                </h2>
                <ul className="mt-4 space-y-4">
                  {requirements.map((item) => {
                    const document = verification.documents.find(
                      (entry) => entry.documentType === item.documentType,
                    );
                    const upload = documentUploads[item.documentType];
                    const uploadPending =
                      upload?.status === "uploading" ||
                      upload?.status === "processing";
                    const correctionRequested =
                      document?.status === "REJECTED";
                    const canUpload =
                      verification.status === "DRAFT" || correctionRequested;
                    const cannotReplaceApproved =
                      document?.status === "APPROVED";
                    const scanStatus =
                      upload?.status === "success"
                        ? upload.scanStatus
                        : document?.scanStatus;
                    const displayedStatus =
                      upload?.status === "processing"
                        ? "PROCESSING"
                        : upload?.status === "uploading"
                          ? "UPLOADING"
                          : document?.status ?? "Not provided";
                    return (
                      <li
                        key={item.documentType}
                        className="rounded-xl border border-slate-200 p-4 text-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <div>
                            <p className="font-medium text-slate-800">
                              {item.displayName}
                            </p>
                            <p className="mt-1 text-xs capitalize text-slate-500">
                              {item.applicability.toLowerCase().replaceAll("_", " ")}
                            </p>
                          </div>
                          <span
                            className={`rounded-full px-2.5 py-1 text-xs font-semibold ${
                              upload?.status === "error" ||
                                  document?.status === "REJECTED" ||
                                  scanStatus === "INFECTED" ||
                                  scanStatus === "FAILED"
                                ? "bg-red-100 text-red-800"
                                : document?.status === "APPROVED"
                                ? "bg-emerald-100 text-emerald-800"
                                : upload?.status === "processing"
                                  ? "bg-teal-100 text-teal-800"
                                  : upload?.status === "uploading"
                                    ? "bg-blue-100 text-blue-800"
                                    : document
                                    ? "bg-amber-100 text-amber-800"
                                    : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {displayedStatus}
                          </span>
                        </div>
                        {document?.rejectionReason && (
                          <p className="mt-3 rounded-lg bg-red-50 p-3 text-xs text-red-800">
                            Feedback: {document.rejectionReason}
                          </p>
                        )}
                        {document && (
                          <div className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                            <p>
                              Review status:{" "}
                              <span className="font-semibold">
                                {document.status.replaceAll("_", " ")}
                              </span>
                            </p>
                            <p className="mt-1">
                              Security scan:{" "}
                              <span className="font-semibold">
                                {(scanStatus ?? "PENDING").replaceAll("_", " ")}
                              </span>
                            </p>
                            <p className="mt-1">{scanGuidance(scanStatus)}</p>
                          </div>
                        )}
                        {upload && (
                          <div
                            aria-live="polite"
                            className={`mt-3 rounded-lg p-3 text-xs ${
                              upload.status === "error"
                                ? "bg-red-50 text-red-800"
                                : upload.status === "success"
                                  ? "bg-emerald-50 text-emerald-800"
                                  : "bg-teal-50 text-teal-900"
                            }`}
                            role={upload.status === "error" ? "alert" : "status"}
                          >
                            <p className="break-all font-medium">
                              {upload.fileName}
                              <span className="ml-2 font-normal">
                                {formatFileSize(upload.fileSize)}
                              </span>
                            </p>
                            {upload.status === "uploading" ||
                            upload.status === "processing" ? (
                              <div className="mt-2">
                                <p>
                                  {upload.status === "processing"
                                    ? "Transfer complete. Waiting for the server to store, scan, and register this document."
                                    : upload.progress === null
                                      ? "Uploading..."
                                      : `Uploading... ${upload.progress}%`}
                                </p>
                                <progress
                                  aria-label={`Upload progress for ${item.displayName}`}
                                  className="mt-1 h-2 w-full accent-teal-700"
                                  max={100}
                                  value={
                                    upload.status === "processing"
                                      ? 100
                                      : (upload.progress ?? undefined)
                                  }
                                />
                              </div>
                            ) : upload.status === "error" ? (
                              <p className="mt-1">{upload.message}</p>
                            ) : (
                              <p className="mt-1">
                                Uploaded to private storage.{" "}
                                {scanGuidance(upload.scanStatus)}
                              </p>
                            )}
                          </div>
                        )}
                        {canUpload && !cannotReplaceApproved && (
                          <div className="mt-4">
                            <p className="mb-2 text-xs font-medium text-slate-700">
                              {document ? "Replace document" : "Upload document"}
                            </p>
                            <DocumentDropzone
                              documentType={item.displayName}
                              disabled={uploadPending}
                              onSelect={(file) =>
                                void uploadDocument(item.documentType, file)
                              }
                            />
                          </div>
                        )}
                        {correctionRequested &&
                          document?.currentVersionId && (
                            <button
                              type="button"
                              disabled={saving}
                              onClick={() => void removeDocument(item.documentType)}
                              className="mt-3 rounded-lg border border-red-300 px-3 py-2 text-xs font-semibold text-red-700 disabled:opacity-60"
                            >
                              Remove active document
                            </button>
                          )}
                        {canUpload && cannotReplaceApproved && (
                          <p className="mt-3 text-xs text-slate-500">
                            This document is approved and cannot be replaced
                            unless an administrator requests a correction.
                          </p>
                        )}
                      </li>
                    );
                  })}
                </ul>
                <p className="mt-4 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
                  Documents are uploaded through private storage and remain
                  quarantined until the security scan and review requirements
                  are satisfied. Do not send identity documents by email.
                </p>
              </section>

              <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="font-semibold text-slate-800">
                  Privacy notice and submission
                </h2>
                {notice ? (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-600">
                    <a
                      className="text-[#278c83] underline"
                      href={notice.contentReference}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Read privacy notice v{notice.version}
                    </a>
                    <button
                      type="button"
                      disabled={saving || acknowledged}
                      onClick={() => void acknowledgeNotice()}
                      className="rounded-lg border border-slate-300 px-3 py-2 text-sm disabled:opacity-60"
                    >
                      {acknowledged ? "Acknowledged" : "Acknowledge notice"}
                    </button>
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-amber-800">
                    A published privacy notice is not configured for this
                    business. Submission remains unavailable.
                  </p>
                )}
                <p className="mt-3 text-xs text-slate-500">
                  Acknowledgment records the notice version shown and is not
                  consent.
                </p>
                {verification.reviews?.[0]?.reason && (
                  <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">
                    Latest reviewer feedback: {verification.reviews[0].reason}
                  </p>
                )}
                {verification.status === "DRAFT" && (
                  <div className="mt-5 flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void saveDraft()}
                      className="rounded-lg border border-slate-300 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-60"
                    >
                      {saving ? "Saving..." : "Save draft"}
                    </button>
                    <button
                      type="button"
                      disabled={
                        saving || !acknowledged || missingDocuments.length > 0
                      }
                      onClick={() => void submitApplication()}
                      className="rounded-lg bg-[#278c83] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Submit for review
                    </button>
                  </div>
                )}
                {verification.status === "ACTION_REQUIRED" && (
                  <div className="mt-5">
                    <button
                      type="button"
                      disabled={saving}
                      onClick={() => void resubmitApplication()}
                      className="rounded-lg bg-[#278c83] px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      Resubmit corrections
                    </button>
                  </div>
                )}
              </section>
            </>
          )}
        </>
      )}
    </main>
  );
}
