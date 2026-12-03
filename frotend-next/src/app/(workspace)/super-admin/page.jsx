"use client";

import { useEffect, useMemo, useState } from "react";

import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock3,
  ExternalLink,
  FileText,
  Loader2,
  RefreshCw,
  Trash2,
  XCircle,
} from "lucide-react";

import {
  deleteAdmissionApplication,
  getAdmissionApplications,
  updateAdmissionStatus,
} from "@/lib/services/admissionAdmin";

// ============================================================
// STAGE LABELS
// ============================================================

const STAGE_LABELS = {
  closedlost: "Rejected",
  4322180847: "Accepted",
  4322180848: "Under Review",
  4322180849: "New Submission",
};

// ============================================================
// NORMALIZE URL FIELD
// Handles both arrays and pipe-separated strings
// ============================================================

const normalizeUrls = (value) => {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split("|")
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
};

// ============================================================
// GET DOCUMENT URLS
// ============================================================

const getDocumentUrls = (application, type) => {
  const normalized = String(type || "")
    .trim()
    .toLowerCase();

  if (normalized.includes("cnic")) {
    return normalizeUrls(application?.cnicUrls);
  }

  if (normalized.includes("matric")) {
    return normalizeUrls(application?.matricUrls);
  }

  if (normalized.includes("fsc")) {
    return normalizeUrls(application?.fscUrls);
  }

  return [];
};

// ============================================================
// MAIN PAGE
// ============================================================

export default function SuperAdminPage() {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [updatingId, setUpdatingId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  // ============================================================
  // LOAD APPLICATIONS
  // ============================================================

  const loadApplications = async ({ silent = false } = {}) => {
    try {
      if (silent) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }

      setError("");

      const response = await getAdmissionApplications();

      const incoming = Array.isArray(response?.applications)
        ? response.applications
        : [];

      // Newest application first
      const sorted = [...incoming].sort(
        (a, b) =>
          new Date(b?.createdAt || 0).getTime() -
          new Date(a?.createdAt || 0).getTime(),
      );

      setApplications(sorted);
    } catch (err) {
      console.error("Failed to load admission applications:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to load admission applications.",
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  // ============================================================
  // INITIAL LOAD + BACKGROUND SYNC
  // ============================================================

  useEffect(() => {
    loadApplications();

    const interval = window.setInterval(() => {
      loadApplications({
        silent: true,
      });
    }, 60_000);

    return () => window.clearInterval(interval);
  }, []);

  // ============================================================
  // COUNTS
  // ============================================================

  const counts = useMemo(() => {
    return applications.reduce(
      (acc, item) => {
        const stage = item?.dealStage;

        acc.total += 1;

        if (stage === "4322180849") {
          acc.newSubmission += 1;
        }

        if (stage === "4322180848") {
          acc.underReview += 1;
        }

        if (stage === "4322180847") {
          acc.accepted += 1;
        }

        if (stage === "closedlost") {
          acc.rejected += 1;
        }

        return acc;
      },
      {
        total: 0,
        newSubmission: 0,
        underReview: 0,
        accepted: 0,
        rejected: 0,
      },
    );
  }, [applications]);

  // ============================================================
  // CHANGE STATUS
  // ============================================================

  const handleStatusChange = async (dealId, status) => {
    try {
      setUpdatingId(dealId);
      setError("");

      await updateAdmissionStatus(dealId, status);

      await loadApplications({
        silent: true,
      });
    } catch (err) {
      console.error("Failed to update admission status:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to update application status.",
      );
    } finally {
      setUpdatingId(null);
    }
  };

  // ============================================================
  // DELETE APPLICATION
  // ============================================================

  const handleDelete = async (application) => {
    const applicantName =
      application?.name || application?.email || "this application";

    const confirmed = window.confirm(
      `Delete ${applicantName} permanently from the admission system?\n\nThis will permanently delete the HubSpot contact and remove the application from this dashboard.`,
    );

    if (!confirmed) {
      return;
    }

    try {
      setDeletingId(application.dealId);
      setError("");

      await deleteAdmissionApplication(
        application.dealId,
        application.contactId,
      );

      // Immediate UI update
      setApplications((current) =>
        current.filter((item) => item.dealId !== application.dealId),
      );
    } catch (err) {
      console.error("Failed to delete admission application:", err);

      setError(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to delete this application.",
      );
    } finally {
      setDeletingId(null);
    }
  };

  // ============================================================
  // INITIAL SKELETON
  // ============================================================

  if (loading) {
    return <SuperAdminSkeleton />;
  }

  // ============================================================
  // PAGE
  // ============================================================

  return (
    <div className="min-h-full overflow-y-auto bg-slate-50/60 p-5 sm:p-8">
      <div className="mx-auto max-w-7xl">
        {/* ================================================== */}
        {/* HEADER */}
        {/* ================================================== */}

        <div className="mb-8 flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <div className="mb-2 inline-flex items-center gap-2 rounded-xl bg-purple-100 px-3 py-1.5 text-xs font-bold text-purple-700">
              <FileText className="h-3.5 w-3.5" />
              Admission Evaluation
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900">
              Super Admin
            </h1>

            <p className="mt-2 text-sm text-slate-500">
              Review applications, AI evaluation results, documents and
              admission stages.
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              loadApplications({
                silent: true,
              })
            }
            disabled={refreshing}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-4 py-3 text-xs font-bold text-slate-700 shadow-sm ring-1 ring-slate-100 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* ================================================== */}
        {/* ERROR */}
        {/* ================================================== */}

        {error && (
          <div className="mb-6 rounded-2xl border border-red-100 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">
            {error}
          </div>
        )}

        {/* ================================================== */}
        {/* STATS */}
        {/* ================================================== */}

        <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            label="Total"
            value={counts.total}
            icon={<FileText className="h-4 w-4" />}
          />

          <StatCard
            label="New"
            value={counts.newSubmission}
            icon={<FileText className="h-4 w-4" />}
          />

          <StatCard
            label="Under Review"
            value={counts.underReview}
            icon={<Clock3 className="h-4 w-4" />}
          />

          <StatCard
            label="Accepted"
            value={counts.accepted}
            icon={<CheckCircle2 className="h-4 w-4" />}
          />

          <StatCard
            label="Rejected"
            value={counts.rejected}
            icon={<XCircle className="h-4 w-4" />}
          />
        </div>

        {/* ================================================== */}
        {/* EMPTY STATE */}
        {/* ================================================== */}

        {applications.length === 0 ? (
          <div className="rounded-3xl border border-white/80 bg-white/85 p-12 text-center shadow-sm backdrop-blur-xl">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-purple-50 text-purple-600">
              <FileText className="h-7 w-7" />
            </div>

            <h2 className="text-lg font-extrabold text-slate-800">
              No admission applications
            </h2>

            <p className="mt-2 text-sm text-slate-500">
              New submissions from the admission form will appear here.
            </p>
          </div>
        ) : (
          <div className="space-y-6">
            {applications.map((application) => {
              const aiProfile = application?.aiSummary?.profile || {};

              const rawDocuments = Array.isArray(
                application?.aiSummary?.documents,
              )
                ? application.aiSummary.documents
                : [];

              const documents = rawDocuments.map((document) => ({
                ...document,
                cloudinaryUrls: getDocumentUrls(application, document.type),
              }));

              const currentStageLabel =
                STAGE_LABELS[application.dealStage] ||
                application.dealStage ||
                "Unknown";

              return (
                <ApplicationCard
                  key={application.dealId}
                  application={application}
                  aiProfile={aiProfile}
                  documents={documents}
                  currentStageLabel={currentStageLabel}
                  updating={updatingId === application.dealId}
                  deleting={deletingId === application.dealId}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                />
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

// ============================================================
// SKELETON
// ============================================================

function SuperAdminSkeleton() {
  return (
    <div className="min-h-full overflow-y-auto bg-slate-50/60 p-5 sm:p-8">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div className="w-full">
            <div className="mb-3 h-6 w-48 animate-pulse rounded-xl bg-slate-200" />
            <div className="h-10 w-64 animate-pulse rounded-xl bg-slate-200" />
            <div className="mt-3 h-4 w-full max-w-xl animate-pulse rounded-xl bg-slate-200" />
          </div>

          <div className="hidden h-12 w-28 animate-pulse rounded-xl bg-white ring-1 ring-slate-100 md:block" />
        </div>

        <div className="mb-8 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
          {Array.from({ length: 5 }).map((_, index) => (
            <div
              key={index}
              className="h-24 animate-pulse rounded-2xl bg-white ring-1 ring-slate-100"
            />
          ))}
        </div>

        <div className="space-y-6">
          {Array.from({ length: 3 }).map((_, index) => (
            <ApplicationCardSkeleton key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// APPLICATION CARD SKELETON
// ============================================================

function ApplicationCardSkeleton() {
  return (
    <div className="overflow-hidden rounded-3xl bg-white shadow-sm ring-1 ring-slate-100">
      <div className="border-b border-slate-100 p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          <div className="w-full">
            <div className="h-6 w-64 animate-pulse rounded-lg bg-slate-200" />
            <div className="mt-3 h-4 w-48 animate-pulse rounded-lg bg-slate-200" />
            <div className="mt-3 h-3 w-40 animate-pulse rounded-lg bg-slate-200" />
          </div>

          <div className="flex gap-3">
            <div className="h-20 w-24 animate-pulse rounded-2xl bg-slate-100" />
            <div className="h-12 w-24 animate-pulse rounded-xl bg-slate-100" />
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="mb-4 h-5 w-44 animate-pulse rounded-lg bg-slate-200" />

        <div className="grid gap-4 lg:grid-cols-3">
          {Array.from({ length: 3 }).map((_, index) => (
            <div
              key={index}
              className="h-48 animate-pulse rounded-2xl bg-slate-50"
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// ============================================================
// STAT CARD
// ============================================================

function StatCard({ label, value, icon }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
          {label}
        </span>

        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
          {icon}
        </div>
      </div>

      <p className="text-2xl font-extrabold text-slate-900">{value}</p>
    </div>
  );
}

// ============================================================
// APPLICATION CARD
// ============================================================

function ApplicationCard({
  application,
  aiProfile,
  documents,
  currentStageLabel,
  updating,
  deleting,
  onStatusChange,
  onDelete,
}) {
  const [showMore, setShowMore] = useState(false);

  return (
    <div className="overflow-hidden rounded-3xl border border-white/80 bg-white/90 shadow-[0_15px_45px_rgba(90,70,130,0.08)] backdrop-blur-2xl">
      {/* ================================================== */}
      {/* ESSENTIAL HEADER */}
      {/* ================================================== */}
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="flex flex-col gap-5 xl:flex-row xl:items-center xl:justify-between">
          {/* Applicant */}
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-xl font-extrabold text-slate-900">
                {application.name || "Unknown Applicant"}
              </h2>

              <StageBadge stage={application.dealStage} />
            </div>

            <p className="mt-1 text-sm text-slate-500">
              {application.email || "No email"}
            </p>

            <p className="mt-2 text-xs text-slate-400">
              {application.createdAt
                ? new Date(application.createdAt).toLocaleString()
                : "Unknown date"}
            </p>
          </div>

          {/* Score + Stage */}
          <div className="flex items-center gap-5">
            <div className="rounded-2xl bg-purple-50 px-5 py-3 text-center">
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-500">
                AI Score
              </p>

              <p className="mt-1 text-2xl font-extrabold text-purple-700">
                {typeof application.score === "number"
                  ? application.score
                  : "-"}
              </p>
            </div>

            <div className="hidden h-12 w-px bg-slate-200 sm:block" />

            <div className="hidden sm:block">
              <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Stage
              </p>

              <p className="mt-1 text-sm font-extrabold text-slate-700">
                {currentStageLabel}
              </p>
            </div>
          </div>
        </div>
      </div>
      {/* ================================================== */}
      {/* DOCUMENTS */}
      {/* ================================================== */}
      <div className="border-b border-slate-100 p-5 sm:p-6">
        <div className="mb-5 flex items-center justify-between gap-4">
          <div>
            <h3 className="text-sm font-extrabold text-slate-800">Documents</h3>
            <p className="mt-1 text-xs text-slate-400">
              Uploaded documents and validation status.
            </p>
          </div>

          <span className="rounded-full bg-slate-100 px-3 py-1 text-[10px] font-extrabold text-slate-500">
            {documents.length}{" "}
            {documents.length === 1 ? "Document" : "Documents"}
          </span>
        </div>

        {documents.length === 0 ? (
          <div className="rounded-2xl bg-slate-50 p-5 text-xs text-slate-400">
            No document analysis found.
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-3">
            {documents.map((document, index) => (
              <DocumentCard key={index} document={document} />
            ))}
          </div>
        )}
      </div>
      {/* ================================================== */}
      {/* VIEW MORE DETAILS */}
      {/* ================================================== */}
      <div className="border-b border-slate-100">
        <button
          type="button"
          onClick={() => setShowMore((current) => !current)}
          className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition hover:bg-slate-50 sm:px-6"
        >
          <div>
            <p className="text-sm font-extrabold text-slate-800">
              {showMore ? "See Less" : "View More Details"}
            </p>

            <p className="mt-0.5 text-xs text-slate-400">
              AI summary, strengths, concerns and document analysis.
            </p>
          </div>

          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600">
            {showMore ? (
              <ChevronUp className="h-4 w-4" />
            ) : (
              <ChevronDown className="h-4 w-4" />
            )}
          </div>
        </button>

        {showMore && (
          <div className="grid gap-6 border-t border-slate-100 p-5 sm:p-6 xl:grid-cols-2">
            {/* AI SUMMARY */}
            <div>
              <div className="mb-3 flex items-center gap-2">
                <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-purple-50 text-purple-600">
                  <FileText className="h-4 w-4" />
                </div>

                <h3 className="text-sm font-extrabold text-slate-800">
                  AI Summary
                </h3>
              </div>

              <div className="rounded-2xl bg-slate-50 p-4">
                <p className="text-sm leading-6 text-slate-600">
                  {aiProfile.summary || "No AI summary available."}
                </p>
              </div>
            </div>

            {/* STRENGTHS & CONCERNS */}
            <div>
              <h3 className="mb-3 text-sm font-extrabold text-slate-800">
                Strengths & Concerns
              </h3>

              <div className="grid gap-3 sm:grid-cols-2">
                {/* STRENGTHS */}
                <div className="rounded-2xl bg-emerald-50 p-4">
                  <p className="mb-2 text-xs font-extrabold text-emerald-700">
                    Strengths
                  </p>

                  {aiProfile.strengths?.length ? (
                    <ul className="space-y-1.5">
                      {aiProfile.strengths.map((item, index) => (
                        <li
                          key={index}
                          className="text-xs leading-5 text-emerald-800"
                        >
                          • {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-emerald-800/70">
                      No strengths available.
                    </p>
                  )}
                </div>

                {/* CONCERNS */}
                <div className="rounded-2xl bg-amber-50 p-4">
                  <p className="mb-2 text-xs font-extrabold text-amber-700">
                    Concerns
                  </p>

                  {aiProfile.concerns?.length ? (
                    <ul className="space-y-1.5">
                      {aiProfile.concerns.map((item, index) => (
                        <li
                          key={index}
                          className="text-xs leading-5 text-amber-800"
                        >
                          • {item}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-xs text-amber-800/70">
                      No concerns available.
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* INDIVIDUAL DOCUMENT DETAILS */}
            {documents.length > 0 && (
              <div className="xl:col-span-2">
                <h3 className="mb-3 text-sm font-extrabold text-slate-800">
                  Document Analysis Details
                </h3>

                <div className="grid gap-4 lg:grid-cols-3">
                  {documents.map((document, index) => (
                    <DocumentDetails key={index} document={document} />
                  ))}
                </div>
              </div>
            )}

            {/* SEE LESS BUTTON AT THE BOTTOM */}
            <div className="xl:col-span-2 pt-2 flex justify-center">
              <button
                type="button"
                onClick={() => {
                  setShowMore(false);
                  // Optional: smoothly scroll back up to the top of the card or section if desired
                }}
                className="inline-flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-xs font-extrabold text-slate-700 transition hover:bg-slate-200"
              >
                <span>See Less</span>
                <ChevronUp className="h-4 w-4" />
              </button>
            </div>
          </div>
        )}
      </div>
      {/* ================================================== */}
      {/* ACTIONS */}
      {/* ================================================== */}
      <div className="flex flex-col gap-4 bg-slate-50/60 p-5 sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div>
          <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
            Review Action
          </p>

          <p className="mt-1 text-sm font-semibold text-slate-600">
            Current:
            <span className="ml-1 font-extrabold text-slate-800">
              {currentStageLabel}
            </span>
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {/* UNDER REVIEW */}
          <button
            type="button"
            disabled={updating || deleting}
            onClick={() => onStatusChange(application.dealId, "under_review")}
            className="inline-flex items-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-extrabold text-slate-700 shadow-sm transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Clock3 className="h-4 w-4" />
            Under Review
          </button>

          {/* ACCEPT */}
          <button
            type="button"
            disabled={updating || deleting}
            onClick={() => onStatusChange(application.dealId, "accepted")}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {updating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Accept
          </button>

          {/* REJECT */}
          <button
            type="button"
            disabled={updating || deleting}
            onClick={() => onStatusChange(application.dealId, "rejected")}
            className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-xs font-extrabold text-white shadow-sm transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <XCircle className="h-4 w-4" />
            Reject
          </button>

          {/* DELETE */}
          <button
            type="button"
            disabled={updating || deleting}
            onClick={() => onDelete(application)}
            className="inline-flex items-center gap-2 rounded-xl border border-red-200 bg-white px-4 py-2.5 text-xs font-extrabold text-red-700 shadow-sm transition hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4" />
            )}
            {deleting ? "Deleting..." : "Delete Permanently"}
          </button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// DOCUMENT CARD
// ============================================================

function DocumentCard({ document }) {
  const valid = document.validityStatus === "valid";
  const urls = normalizeUrls(document.cloudinaryUrls);

  return (
    <div className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm">
      {/* HEADER */}
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-sm font-extrabold capitalize text-slate-800">
            {document.type || "Document"}
          </p>

          <p className="mt-0.5 truncate text-[10px] text-slate-400">
            {document.fileName || "Document"}
          </p>
        </div>

        <span
          className={`shrink-0 rounded-full px-2.5 py-1 text-[10px] font-extrabold ${
            valid
              ? "bg-emerald-100 text-emerald-700"
              : "bg-red-100 text-red-700"
          }`}
        >
          {valid ? "VALID" : "INVALID"}
        </span>
      </div>

      {/* ESSENTIAL STATUS */}
      <div className="mb-3 rounded-xl bg-slate-50 p-3">
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Confidence
          </span>

          <span className="text-xs font-extrabold text-slate-700">
            {document.confidence ?? 0}%
          </span>
        </div>
      </div>

      {/* OPEN DOCUMENT */}
      {urls.length > 0 ? (
        <div className="space-y-2">
          {urls.map((url, index) => (
            <a
              key={index}
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center justify-between gap-3 rounded-xl bg-purple-50 px-3 py-2.5 text-[10px] font-bold text-purple-700 transition hover:bg-purple-100"
            >
              <span>
                {urls.length > 1
                  ? `Open ${document.type || "Document"} ${index + 1}`
                  : `Open ${document.type || "Document"}`}
              </span>

              <ExternalLink className="h-3.5 w-3.5 shrink-0" />
            </a>
          ))}
        </div>
      ) : (
        <div className="rounded-xl bg-slate-50 px-3 py-2.5 text-[10px] font-semibold text-slate-400">
          Document link not available.
        </div>
      )}
    </div>
  );
}

// ============================================================
// DOCUMENT DETAILS
// ============================================================

function DocumentDetails({ document }) {
  return (
    <div className="rounded-2xl bg-slate-50 p-4">
      <p className="mb-3 text-xs font-extrabold capitalize text-slate-700">
        {document.type || "Document"} Analysis
      </p>

      <p className="mb-3 text-xs leading-5 text-slate-500">
        {document.summary || "No document summary available."}
      </p>

      {document.details && (
        <div className="space-y-2 border-t border-slate-200 pt-3">
          <DetailRow label="Name" value={document.details.personName} />
          <DetailRow label="Institution" value={document.details.institution} />
          <DetailRow label="Board" value={document.details.board} />
          <DetailRow label="Year" value={document.details.year} />
          <DetailRow label="Percentage" value={document.details.percentage} />
        </div>
      )}
    </div>
  );
}

// ============================================================
// DETAIL ROW
// ============================================================

function DetailRow({ label, value }) {
  if (value === null || value === undefined || value === "") {
    return null;
  }

  return (
    <div className="flex items-start justify-between gap-3 text-[10px]">
      <span className="font-bold text-slate-400">{label}</span>
      <span className="text-right font-semibold text-slate-600">
        {String(value)}
      </span>
    </div>
  );
}

// ============================================================
// STAGE BADGE
// ============================================================

function StageBadge({ stage }) {
  const config = {
    closedlost: {
      label: "Rejected",
      className: "bg-red-100 text-red-700",
    },
    4322180847: {
      label: "Accepted",
      className: "bg-emerald-100 text-emerald-700",
    },
    4322180848: {
      label: "Under Review",
      className: "bg-amber-100 text-amber-700",
    },
    4322180849: {
      label: "New Submission",
      className: "bg-purple-100 text-purple-700",
    },
  };

  const item = config[stage] || {
    label: stage || "Unknown",
    className: "bg-slate-100 text-slate-600",
  };

  return (
    <span
      className={`rounded-full px-2.5 py-1 text-[10px] font-extrabold ${item.className}`}
    >
      {item.label}
    </span>
  );
}
