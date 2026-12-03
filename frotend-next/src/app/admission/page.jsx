"use client";

import { useMemo, useState } from "react";
import {
  ArrowLeft,
  CheckCircle2,
  FileCheck2,
  FileText,
  GraduationCap,
  IdCard,
  Image as ImageIcon,
  Info,
  Loader2,
  Mail,
  Send,
  ShieldCheck,
  Trash2,
  Upload,
  User,
  X,
} from "lucide-react";
import Link from "next/link";
import { submitAdmissionForm } from "@/lib/services/admission";

// ============================================================
// CONFIGURATION
// ============================================================

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_INTRO_LENGTH = 500;

const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/jpg",
];

const ACCEPTED_PDF_TYPE = "application/pdf";

const initialFiles = {
  cnic: [null, null],
  matric: [null, null],
  fsc: [null, null],
};

const initialUploadModes = {
  cnic: "images",
  matric: "images",
  fsc: "images",
};

// ============================================================
// FILE REQUIREMENTS
// ============================================================

const DOCUMENT_REQUIREMENTS = [
  {
    key: "cnic",
    title: "CNIC",
    description: "Upload a clear copy of your CNIC.",
    helper: "Use front + back images, or one PDF containing the required side/pages.",
    icon: IdCard,
  },
  {
    key: "matric",
    title: "Matric Result",
    description: "Upload your Matric result card/certificate.",
    helper: "Use front + back images, or one PDF containing the required pages.",
    icon: FileText,
  },
  {
    key: "fsc",
    title: "FSc Result",
    description: "Upload your FSc result card/certificate.",
    helper: "Use front + back images, or one PDF containing the required pages.",
    icon: GraduationCap,
  },
];

// ============================================================
// HELPERS
// ============================================================

const getIntroLineCount = (value) => {
  if (!value?.trim()) {
    return 0;
  }

  return value
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean).length;
};

const validateEmail = (email) => {
  const normalizedEmail = email.trim().toLowerCase();

  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail);
};

const validateName = (name) => {
  const normalizedName = name.trim();

  if (normalizedName.length < 3) {
    return "Name must contain at least 3 characters.";
  }

  if (normalizedName.length > 100) {
    return "Name must not exceed 100 characters.";
  }

  if (!/^[a-zA-ZÀ-ÿ\s.'-]+$/.test(normalizedName)) {
    return "Name should contain letters, spaces, apostrophes, dots or hyphens only.";
  }

  return null;
};

const validateFile = (file, mode) => {
  if (!file) {
    return "Invalid file.";
  }

  if (file.size <= 0) {
    return `${file.name} is empty or invalid.`;
  }

  if (file.size > MAX_FILE_SIZE) {
    return `${file.name} exceeds the 10 MB limit.`;
  }

  if (mode === "pdf") {
    if (file.type !== ACCEPTED_PDF_TYPE) {
      return `${file.name} is not a valid PDF. Please upload a PDF file.`;
    }

    return null;
  }

  if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
    return `${file.name} is not a supported image. Use JPG, JPEG or PNG.`;
  }

  return null;
};

const isSameFile = (firstFile, secondFile) => {
  if (!firstFile || !secondFile) {
    return false;
  }

  return (
    firstFile.name === secondFile.name &&
    firstFile.size === secondFile.size &&
    firstFile.lastModified === secondFile.lastModified
  );
};

const isImageFile = (file) => {
  return Boolean(file && ACCEPTED_IMAGE_TYPES.includes(file.type));
};

const isPdfFile = (file) => {
  return Boolean(file && file.type === ACCEPTED_PDF_TYPE);
};

const getRealFiles = (files = []) => {
  return files.filter(Boolean);
};

const isDocumentComplete = (documentFiles = []) => {
  const realFiles = getRealFiles(documentFiles);

  const imageCount = realFiles.filter(isImageFile).length;
  const pdfCount = realFiles.filter(isPdfFile).length;

  return imageCount === 2 || pdfCount === 1;
};

// ============================================================
// PAGE
// ============================================================

export default function AdmissionPage() {
  const [form, setForm] = useState({
    name: "",
    email: "",
    introduction: "",
  });

  const [files, setFiles] = useState(initialFiles);

  const [uploadModes, setUploadModes] = useState(initialUploadModes);

  const [loading, setLoading] = useState(false);

  const [showSubmissionModal, setShowSubmissionModal] = useState(false);

  const [success, setSuccess] = useState("");

  const [error, setError] = useState("");

  // ==========================================================
  // DERIVED VALUES
  // ==========================================================

  const totalFiles = useMemo(() => {
    return (
      getRealFiles(files.cnic).length +
      getRealFiles(files.matric).length +
      getRealFiles(files.fsc).length
    );
  }, [files]);

  const introLineCount = useMemo(
    () => getIntroLineCount(form.introduction),
    [form.introduction],
  );

  const documentsCompleted = [
    isDocumentComplete(files.cnic),
    isDocumentComplete(files.matric),
    isDocumentComplete(files.fsc),
  ].filter(Boolean).length;

  const allDocumentsUploaded = documentsCompleted === 3;

  const isFormReady =
    Boolean(form.name.trim()) &&
    Boolean(form.email.trim()) &&
    introLineCount >= 3 &&
    introLineCount <= 4 &&
    allDocumentsUploaded;

  // ==========================================================
  // INPUT CHANGE
  // ==========================================================

  const handleInputChange = (event) => {
    const { name, value } = event.target;

    setForm((previous) => ({
      ...previous,
      [name]: value,
    }));

    if (error) {
      setError("");
    }

    if (success) {
      setSuccess("");
    }
  };

  // ==========================================================
  // CHANGE IMAGE/PDF MODE
  // ==========================================================

  const handleUploadModeChange = (documentType, mode) => {
    setUploadModes((previous) => ({
      ...previous,
      [documentType]: mode,
    }));

    // Clear files when switching between image and PDF mode
    setFiles((previous) => ({
      ...previous,
      [documentType]: mode === "images" ? [null, null] : [null],
    }));

    setError("");
    setSuccess("");
  };

  // ==========================================================
  // IMAGE UPLOAD
  // Front Side / Back Side
  // ==========================================================

  const handleImageUpload = (documentType, side, event) => {
    const selectedFile = event.target.files?.[0];

    event.target.value = "";

    if (!selectedFile) {
      return;
    }

    setError("");
    setSuccess("");

    const validationError = validateFile(selectedFile, "images");

    if (validationError) {
      setError(validationError);
      return;
    }

    setFiles((previous) => {
      const currentFiles = [...(previous[documentType] || [null, null])];

      const duplicate = getRealFiles(currentFiles).some((existingFile) =>
        isSameFile(existingFile, selectedFile),
      );

      if (duplicate) {
        setError(`${selectedFile.name} has already been selected.`);
        return previous;
      }

      const sideIndex = side === "front" ? 0 : 1;

      currentFiles[sideIndex] = selectedFile;

      return {
        ...previous,
        [documentType]: currentFiles,
      };
    });
  };

  // ==========================================================
  // PDF UPLOAD
  // ==========================================================

  const handlePdfUpload = (documentType, event) => {
    const selectedFile = event.target.files?.[0];

    event.target.value = "";

    if (!selectedFile) {
      return;
    }

    setError("");
    setSuccess("");

    const validationError = validateFile(selectedFile, "pdf");

    if (validationError) {
      setError(validationError);
      return;
    }

    setFiles((previous) => ({
      ...previous,
      [documentType]: [selectedFile],
    }));
  };

  // ==========================================================
  // REMOVE IMAGE/PDF
  // ==========================================================

  const removeDocumentFile = (documentType, index) => {
    setFiles((previous) => {
      const currentFiles = [...(previous[documentType] || [])];

      if (uploadModes[documentType] === "images") {
        currentFiles[index] = null;
      } else {
        currentFiles[index] = null;
      }

      return {
        ...previous,
        [documentType]: currentFiles,
      };
    });

    setError("");
  };

  // ==========================================================
  // RESET FORM
  // ==========================================================

  const resetForm = () => {
    setForm({
      name: "",
      email: "",
      introduction: "",
    });

    setFiles({
      cnic: [null, null],
      matric: [null, null],
      fsc: [null, null],
    });

    setUploadModes({
      cnic: "images",
      matric: "images",
      fsc: "images",
    });
  };

  // ==========================================================
  // SUBMIT
  // ==========================================================

  const handleSubmit = async (event) => {
    event.preventDefault();

    setError("");
    setSuccess("");

    // --------------------------------------------------------
    // NAME
    // --------------------------------------------------------

    const nameError = validateName(form.name);

    if (nameError) {
      setError(nameError);
      return;
    }

    // --------------------------------------------------------
    // EMAIL
    // --------------------------------------------------------

    const normalizedEmail = form.email.trim().toLowerCase();

    if (!validateEmail(normalizedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    // --------------------------------------------------------
    // INTRODUCTION
    // --------------------------------------------------------

    const introduction = form.introduction.trim();

    const lineCount = getIntroLineCount(introduction);

    if (!introduction) {
      setError("Please introduce yourself in 3 to 4 lines.");
      return;
    }

    if (lineCount < 3) {
      setError("Your introduction must contain at least 3 lines.");
      return;
    }

    if (lineCount > 4) {
      setError("Your introduction must not exceed 4 lines.");
      return;
    }

    if (introduction.length > MAX_INTRO_LENGTH) {
      setError(
        `Your introduction must not exceed ${MAX_INTRO_LENGTH} characters.`,
      );
      return;
    }

    // --------------------------------------------------------
    // REQUIRED DOCUMENTS
    // --------------------------------------------------------

    if (!isDocumentComplete(files.cnic)) {
      setError(
        "CNIC is required. Upload both Front and Back images, or one PDF.",
      );
      return;
    }

    if (!isDocumentComplete(files.matric)) {
      setError(
        "Matric Result is required. Upload both images, or one PDF.",
      );
      return;
    }

    if (!isDocumentComplete(files.fsc)) {
      setError(
        "FSc Result is required. Upload both images, or one PDF.",
      );
      return;
    }

    // --------------------------------------------------------
    // FINAL FILE VALIDATION
    // --------------------------------------------------------

    const documentEntries = [
      ["cnic", files.cnic],
      ["matric", files.matric],
      ["fsc", files.fsc],
    ];

    for (const [documentType, documentFiles] of documentEntries) {
      const mode = uploadModes[documentType];

      for (const file of getRealFiles(documentFiles)) {
        const validationError = validateFile(file, mode);

        if (validationError) {
          setError(validationError);
          return;
        }
      }
    }

    // --------------------------------------------------------
    // BUILD FORM DATA
    // --------------------------------------------------------

    setLoading(true);

    // Show receipt modal immediately
    setShowSubmissionModal(true);

    try {
      const formData = new FormData();

      formData.append("name", form.name.trim());

      formData.append("email", normalizedEmail);

      formData.append("message", introduction);

      // ------------------------------------------------------
      // CNIC
      // ------------------------------------------------------

      getRealFiles(files.cnic).forEach((file) => {
        formData.append("cnic", file);
      });

      // ------------------------------------------------------
      // MATRIC
      // ------------------------------------------------------

      getRealFiles(files.matric).forEach((file) => {
        formData.append("matric", file);
      });

      // ------------------------------------------------------
      // FSC
      // ------------------------------------------------------

      getRealFiles(files.fsc).forEach((file) => {
        formData.append("fsc", file);
      });

      // Existing API service
      await submitAdmissionForm(formData);

      setSuccess(
        "Your admission application has been submitted successfully. Our team will review your documents and application.",
      );

      resetForm();
    } catch (err) {
      setShowSubmissionModal(false);

      console.error("Admission form submission error:", err);

      const message =
        err?.response?.data?.message ||
        err?.message ||
        "Unable to submit your application. Please try again.";

      setError(message);
    } finally {
      setLoading(false);
    }
  };

  // ==========================================================
  // RENDER
  // ==========================================================

  return (
    <>
      {/* ======================================================
          SUBMISSION MODAL
      ====================================================== */}

      {showSubmissionModal && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-labelledby="submission-modal-title"
        >
          <div className="w-full max-w-md rounded-[28px] border border-white/80 bg-white p-7 text-center shadow-[0_30px_100px_rgba(15,23,42,0.25)]">
            {/* ICON */}

            <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-600/20">
              {loading ? (
                <Loader2 className="h-8 w-8 animate-spin" />
              ) : (
                <CheckCircle2 className="h-8 w-8" />
              )}
            </div>

            {/* TITLE */}

            <h2
              id="submission-modal-title"
              className="text-2xl font-extrabold tracking-tight text-slate-900"
            >
              Your Data Has Been Received
            </h2>

            {/* MESSAGE */}

            <p className="mx-auto mt-3 max-w-sm text-sm leading-6 text-slate-500">
              Your application has been received and your documents are now
              being processed by our admission evaluation system.
            </p>

            {/* PROCESSING BOX */}

            <div className="mt-5 rounded-2xl border border-purple-100 bg-purple-50/70 p-4 text-left">
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin text-purple-600" />

                <p className="text-xs font-extrabold text-purple-800">
                  Processing In Background
                </p>
              </div>

              <p className="mt-2 text-xs leading-5 text-purple-700/80">
                You do not need to keep this page open for the AI evaluation.
                The processing will continue on our server.
              </p>
            </div>

            {/* EMAIL INFO */}

            <div className="mt-4 rounded-2xl border border-slate-100 bg-slate-50 p-4 text-left">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
                  <Mail className="h-4 w-4" />
                </div>

                <div>
                  <p className="text-xs font-extrabold text-slate-800">
                    Check Your Email
                  </p>

                  <p className="mt-1 text-xs leading-5 text-slate-500">
                    You will receive an email about your application status.
                    Please also check your spam or junk folder.
                  </p>
                </div>
              </div>
            </div>

            {/* FAILURE NOTE */}

            <div className="mt-4 rounded-2xl border border-amber-100 bg-amber-50/70 p-4 text-left">
              <p className="text-xs font-extrabold text-amber-800">
                Important
              </p>

              <p className="mt-1 text-xs leading-5 text-amber-700/80">
                In the rare case that the information cannot be processed,
                you will receive an email asking you to submit the form again.
              </p>
            </div>

            {/* BUTTON */}

            {loading ? (
              <p className="mt-5 text-xs font-semibold text-slate-400">
                Sending your submission...
              </p>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmissionModal(false)}
                className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-6 py-3 text-sm font-extrabold text-white shadow-lg shadow-purple-600/20 transition hover:scale-[1.01] active:scale-[0.98]"
              >
                Done
              </button>
            )}
          </div>
        </div>
      )}

      {/* ======================================================
          MAIN PAGE
      ====================================================== */}

      <main className="relative min-h-screen overflow-hidden bg-[#f5f2fa] px-4 py-6 font-sans sm:px-6 sm:py-8 lg:px-8">
        {/* ======================================================
            BACKGROUND
        ====================================================== */}

        <div className="pointer-events-none absolute inset-0 overflow-hidden">
          <div
            className="absolute inset-0"
            style={{
              background: `
                radial-gradient(circle at 8% 18%, rgba(218,232,255,0.9) 0%, transparent 36%),
                radial-gradient(circle at 92% 15%, rgba(235,215,255,0.92) 0%, transparent 38%),
                radial-gradient(circle at 50% 110%, rgba(255,220,235,0.82) 0%, transparent 42%),
                linear-gradient(135deg, #faf8fc 0%, #eee9f7 100%)
              `,
            }}
          />

          <div
            className="absolute -right-28 -top-28 h-80 w-80 rounded-full opacity-60"
            style={{
              background:
                "radial-gradient(circle at 35% 35%, #ffffff 0%, #dac5ff 52%, #a87bf3 100%)",
              boxShadow: "0 30px 70px rgba(140,90,220,0.18)",
            }}
          />

          <div
            className="absolute -bottom-32 -left-28 h-96 w-96 rounded-full opacity-55"
            style={{
              background:
                "radial-gradient(circle at 50% 35%, #ffffff 0%, #d9ebff 48%, #93bff7 100%)",
            }}
          />
        </div>

        {/* ======================================================
            PAGE CONTENT
        ====================================================== */}

        <div className="relative z-10 mx-auto max-w-6xl">
          {/* ====================================================
              BACK BUTTON
          ==================================================== */}

          <div className="mb-6">
            <Link
              href="/dashboard"
              className="inline-flex items-center gap-2 rounded-xl border border-white/80 bg-white/80 px-4 py-2.5 text-sm font-semibold text-slate-600 shadow-sm backdrop-blur-md transition hover:bg-white hover:text-purple-700"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to Dashboard
            </Link>
          </div>

          {/* ====================================================
              HEADER
          ==================================================== */}

          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 text-white shadow-xl shadow-purple-600/20">
              <GraduationCap className="h-8 w-8" />
            </div>

            <div className="mb-3 inline-flex items-center gap-2 rounded-full bg-white/80 px-3.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wider text-purple-700 shadow-sm ring-1 ring-purple-100">
              <ShieldCheck className="h-3.5 w-3.5" />
              Admission Application
            </div>

            <h1 className="text-3xl font-extrabold tracking-tight text-slate-900 sm:text-4xl lg:text-5xl">
              Admission Evaluation Form
            </h1>

            <p className="mx-auto mt-3 max-w-2xl text-sm leading-6 text-slate-500 sm:text-base">
              Complete your profile, upload the required academic documents,
              and introduce yourself. Your application will be reviewed by our
              admission evaluation system.
            </p>
          </div>

          {/* ====================================================
              APPLICATION CHECKLIST
          ==================================================== */}

          <div className="mb-6 rounded-2xl border border-white/80 bg-white/75 p-4 shadow-sm backdrop-blur-xl sm:p-5">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Application Checklist
                </p>

                <p className="mt-1 text-sm font-semibold text-slate-700">
                  {documentsCompleted}/3 required documents completed
                </p>
              </div>

              <div className="flex gap-2">
                {DOCUMENT_REQUIREMENTS.map((document) => {
                  const completed = isDocumentComplete(files[document.key]);

                  return (
                    <div
                      key={document.key}
                      className={`flex h-9 w-9 items-center justify-center rounded-xl ${
                        completed
                          ? "bg-emerald-100 text-emerald-600"
                          : "bg-slate-100 text-slate-400"
                      }`}
                      title={
                        completed
                          ? `${document.title} completed`
                          : `${document.title} required`
                      }
                    >
                      {completed ? (
                        <CheckCircle2 className="h-4 w-4" />
                      ) : (
                        <document.icon className="h-4 w-4" />
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* ====================================================
              MAIN CARD
          ==================================================== */}

          <div className="overflow-hidden rounded-[30px] border border-white/80 bg-white/85 shadow-[0_25px_70px_rgba(90,70,130,0.12)] backdrop-blur-2xl">
            <form
              onSubmit={handleSubmit}
              noValidate
              className="p-5 sm:p-8 lg:p-10"
            >
              {/* ==================================================
                  PERSONAL INFORMATION
              ================================================== */}

              <section>
                <SectionHeading
                  number="01"
                  title="Personal Information"
                  description="Provide your basic contact details."
                />

                <div className="grid gap-5 md:grid-cols-2">
                  {/* NAME */}

                  <FormField
                    label="Full Name"
                    required
                    hint="Enter your name as shown on your official documents."
                  >
                    <div className="relative">
                      <User className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-500" />

                      <input
                        type="text"
                        name="name"
                        value={form.name}
                        onChange={handleInputChange}
                        placeholder="Full Name"
                        maxLength={100}
                        autoComplete="name"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-11 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-100"
                      />
                    </div>
                  </FormField>

                  {/* EMAIL */}

                  <FormField
                    label="Email Address"
                    required
                    hint="We will use this email for application updates."
                  >
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-purple-500" />

                      <input
                        type="email"
                        name="email"
                        value={form.email}
                        onChange={handleInputChange}
                        placeholder="candidate@example.com"
                        maxLength={150}
                        autoComplete="email"
                        className="w-full rounded-2xl border border-slate-200 bg-white px-11 py-3.5 text-sm text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-100"
                      />
                    </div>
                  </FormField>
                </div>
              </section>

              {/* ==================================================
                  DIVIDER
              ================================================== */}

              <div className="my-10 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              {/* ==================================================
                  INTRODUCTION
              ================================================== */}

              <section>
                <SectionHeading
                  number="02"
                  title="Introduce Yourself"
                  description="Tell us a little about yourself in 3 to 4 lines."
                />

                <div className="rounded-2xl border border-purple-100 bg-purple-50/60 p-4 sm:p-5">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-purple-600 shadow-sm">
                      <Info className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-xs font-extrabold text-purple-800">
                        What should you write?
                      </p>

                      <p className="mt-1 text-xs leading-5 text-purple-700/80">
                        Briefly mention your educational background, interests,
                        skills, career goals, or anything relevant you would
                        like the admission team to know.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="mt-5">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <label className="text-sm font-bold text-slate-700">
                      Your Introduction
                      <span className="ml-1 text-red-500">*</span>
                    </label>

                    <span
                      className={`text-[11px] font-extrabold ${
                        introLineCount >= 3 && introLineCount <= 4
                          ? "text-emerald-600"
                          : "text-slate-400"
                      }`}
                    >
                      {introLineCount}/4 lines
                    </span>
                  </div>

                  <textarea
                    name="introduction"
                    value={form.introduction}
                    onChange={handleInputChange}
                    rows={5}
                    maxLength={MAX_INTRO_LENGTH}
                   placeholder={`Example:
I recently completed my intermediate education and have a strong interest in technology and learning.
I enjoy building practical skills and solving real-world problems.
My goal is to continue my education in a field where I can grow professionally.
I am motivated to learn, contribute and build a successful career.`}
                    className="w-full resize-none rounded-2xl border border-slate-200 bg-white px-4 py-3.5 text-sm leading-6 text-slate-800 outline-none transition placeholder:text-slate-400 focus:border-purple-400 focus:ring-4 focus:ring-purple-100"
                  />

                  <div className="mt-2 flex items-center justify-between gap-3">
                    <p className="text-[11px] text-slate-400">
                      Please write exactly 3–4 lines.
                    </p>

                    <p className="text-[11px] text-slate-400">
                      {form.introduction.length} / {MAX_INTRO_LENGTH}
                    </p>
                  </div>
                </div>
              </section>

              {/* ==================================================
                  DIVIDER
              ================================================== */}

              <div className="my-10 h-px bg-gradient-to-r from-transparent via-slate-200 to-transparent" />

              {/* ==================================================
                  DOCUMENTS
              ================================================== */}

              <section>
                <SectionHeading
                  number="03"
                  title="Required Documents"
                  description="Complete each document using either Images or PDF mode."
                />

                <div className="mb-6 rounded-2xl border border-amber-100 bg-amber-50/70 p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white text-amber-600 shadow-sm">
                      <FileCheck2 className="h-4 w-4" />
                    </div>

                    <div>
                      <p className="text-xs font-extrabold text-amber-800">
                        Document requirements
                      </p>

                      <p className="mt-1 text-xs leading-5 text-amber-700/80">
                        For each document, select Images to upload Front and
                        Back, or select PDF to upload one PDF containing the
                        required pages.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid gap-5 lg:grid-cols-3">
                  {DOCUMENT_REQUIREMENTS.map((document) => (
                    <DocumentUploadCard
                      key={document.key}
                      title={document.title}
                      description={document.description}
                      helper={document.helper}
                      icon={document.icon}
                      files={files[document.key]}
                      uploadMode={uploadModes[document.key]}
                      required
                      onModeChange={(mode) =>
                        handleUploadModeChange(document.key, mode)
                      }
                      onImageUpload={(side, event) =>
                        handleImageUpload(document.key, side, event)
                      }
                      onPdfUpload={(event) =>
                        handlePdfUpload(document.key, event)
                      }
                      onRemove={(index) =>
                        removeDocumentFile(document.key, index)
                      }
                    />
                  ))}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                  <span>Images: JPG, JPEG, PNG</span>

                  <span className="h-1 w-1 rounded-full bg-slate-300" />

                  <span>PDF: PDF only</span>

                  <span className="h-1 w-1 rounded-full bg-slate-300" />

                  <span>Maximum 10 MB per file</span>
                </div>
              </section>

              {/* ==================================================
                  STATUS
              ================================================== */}

              {error && (
                <div className="mt-8 flex items-start gap-3 rounded-2xl border border-red-100 bg-red-50 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-red-600">
                    <X className="h-4 w-4" />
                  </div>

                  <div>
                    <p className="text-xs font-extrabold text-red-800">
                      Submission Error
                    </p>

                    <p className="mt-1 text-sm leading-5 text-red-700">
                      {error}
                    </p>
                  </div>
                </div>
              )}

              {success && (
                <div className="mt-8 flex items-start gap-3 rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-white text-emerald-600">
                    <CheckCircle2 className="h-4 w-4" />
                  </div>

                  <div>
                    <p className="text-xs font-extrabold text-emerald-800">
                      Application Submitted
                    </p>

                    <p className="mt-1 text-sm leading-5 text-emerald-700">
                      {success}
                    </p>
                  </div>
                </div>
              )}

              {/* ==================================================
                  SUBMIT AREA
              ================================================== */}

              <div className="mt-10 border-t border-slate-100 pt-6">
                <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
                  <div>
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="inline-flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2">
                        <FileText className="h-4 w-4 text-purple-500" />

                        <span className="text-xs font-bold text-slate-600">
                          {totalFiles} selected
                          {totalFiles === 1 ? " file" : " files"}
                        </span>
                      </div>

                      <div
                        className={`inline-flex items-center gap-2 rounded-xl px-3 py-2 ${
                          allDocumentsUploaded
                            ? "bg-emerald-50 text-emerald-700"
                            : "bg-amber-50 text-amber-700"
                        }`}
                      >
                        {allDocumentsUploaded ? (
                          <CheckCircle2 className="h-4 w-4" />
                        ) : (
                          <ShieldCheck className="h-4 w-4" />
                        )}

                        <span className="text-xs font-bold">
                          {documentsCompleted}/3 documents
                        </span>
                      </div>
                    </div>

                    <p className="mt-2 max-w-xl text-[11px] leading-5 text-slate-400">
                      By submitting, make sure that your personal information
                      and uploaded documents are accurate and readable.
                    </p>
                  </div>

                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex min-h-[52px] min-w-[210px] items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-purple-600 to-indigo-600 px-7 py-3.5 text-sm font-extrabold text-white shadow-xl shadow-purple-600/20 transition hover:scale-[1.01] hover:shadow-purple-600/25 active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Submitting...
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        Submit Application
                      </>
                    )}
                  </button>
                </div>

                {!isFormReady && !loading && (
                  <p className="mt-3 text-right text-[11px] font-semibold text-slate-400">
                    Complete all required fields and fulfill each document
                    requirement before submitting.
                  </p>
                )}
              </div>
            </form>
          </div>

          {/* ====================================================
              FOOTER
          ==================================================== */}

          <div className="mt-6 flex flex-col items-center justify-center gap-2 text-center sm:flex-row">
            <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />

            <p className="text-xs text-slate-400">
              Your submitted information and documents will be processed by
              the admission evaluation system.
            </p>
          </div>
        </div>
      </main>
    </>
  );
}

// ============================================================
// SECTION HEADING
// ============================================================

function SectionHeading({ number, title, description }) {
  return (
    <div className="mb-6 flex items-start gap-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-purple-50 text-xs font-extrabold text-purple-600">
        {number}
      </div>

      <div>
        <h2 className="text-lg font-extrabold text-slate-900">{title}</h2>

        <p className="mt-1 text-sm text-slate-400">{description}</p>
      </div>
    </div>
  );
}

// ============================================================
// FORM FIELD
// ============================================================

function FormField({ label, required, hint, children }) {
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3">
        <label className="text-sm font-bold text-slate-700">
          {label}

          {required && <span className="ml-1 text-red-500">*</span>}
        </label>
      </div>

      {children}

      {hint && (
        <p className="mt-2 text-[11px] leading-4 text-slate-400">{hint}</p>
      )}
    </div>
  );
}

// ============================================================
// DOCUMENT UPLOAD CARD
// ============================================================

function DocumentUploadCard({
  title,
  description,
  helper,
  icon: Icon,
  files,
  uploadMode,
  required,
  onModeChange,
  onImageUpload,
  onPdfUpload,
  onRemove,
}) {
  const documentFiles = files || [];

  const frontFile = documentFiles[0] || null;
  const backFile = documentFiles[1] || null;
  const pdfFile = documentFiles[0] || null;

  const isComplete = isDocumentComplete(documentFiles);

  return (
    <div
      className={`rounded-2xl border bg-white/90 p-4 shadow-sm transition ${
        isComplete
          ? "border-emerald-200 ring-2 ring-emerald-50"
          : "border-slate-200"
      }`}
    >
      {/* ------------------------------------------------------
          CARD HEADER
      ------------------------------------------------------ */}

      <div className="mb-4 flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <div
            className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
              isComplete
                ? "bg-emerald-50 text-emerald-600"
                : "bg-purple-50 text-purple-600"
            }`}
          >
            {isComplete ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <Icon className="h-5 w-5" />
            )}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="truncate text-sm font-extrabold text-slate-800">
                {title}
              </h3>

              {required && !isComplete && (
                <span className="shrink-0 rounded-full bg-red-50 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-red-600">
                  Required
                </span>
              )}

              {isComplete && (
                <span className="shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[8px] font-extrabold uppercase tracking-wide text-emerald-600">
                  Completed
                </span>
              )}
            </div>

            <p className="mt-0.5 text-[11px] leading-4 text-slate-400">
              {description}
            </p>
          </div>
        </div>
      </div>

      {/* ------------------------------------------------------
          IMAGE / PDF TABS
      ------------------------------------------------------ */}

      <div className="mb-4 grid grid-cols-2 rounded-xl bg-slate-100 p-1">
        <button
          type="button"
          onClick={() => onModeChange("images")}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold transition ${
            uploadMode === "images"
              ? "bg-white text-purple-700 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <ImageIcon className="h-3.5 w-3.5" />
          Images
        </button>

        <button
          type="button"
          onClick={() => onModeChange("pdf")}
          className={`inline-flex items-center justify-center gap-2 rounded-lg px-3 py-2 text-xs font-extrabold transition ${
            uploadMode === "pdf"
              ? "bg-white text-purple-700 shadow-sm"
              : "text-slate-500 hover:text-slate-700"
          }`}
        >
          <FileText className="h-3.5 w-3.5" />
          PDF
        </button>
      </div>

      {/* ------------------------------------------------------
          IMAGES MODE
      ------------------------------------------------------ */}

      {uploadMode === "images" && (
        <div className="space-y-3">
          <ImageUploadSlot
            side="front"
            file={frontFile}
            onUpload={(event) => onImageUpload("front", event)}
            onRemove={() => onRemove(0)}
          />

          <ImageUploadSlot
            side="back"
            file={backFile}
            onUpload={(event) => onImageUpload("back", event)}
            onRemove={() => onRemove(1)}
          />
        </div>
      )}

      {/* ------------------------------------------------------
          PDF MODE
      ------------------------------------------------------ */}

      {uploadMode === "pdf" && (
        <PdfUploadSlot
          file={pdfFile}
          onUpload={onPdfUpload}
          onRemove={() => onRemove(0)}
        />
      )}

      {/* ------------------------------------------------------
          HELPER
      ------------------------------------------------------ */}

      <p className="mt-3 text-[10px] leading-4 text-slate-400">
        {helper}
      </p>
    </div>
  );
}

// ============================================================
// IMAGE SLOT
// ============================================================

function ImageUploadSlot({ side, file, onUpload, onRemove }) {
  const label = side === "front" ? "Front Side" : "Back Side";

  return (
    <div
      className={`rounded-2xl border p-3 transition ${
        file
          ? "border-emerald-200 bg-emerald-50/50"
          : "border-slate-200 bg-slate-50/60"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-purple-600 shadow-sm">
            <ImageIcon className="h-3.5 w-3.5" />
          </div>

          <div>
            <p className="text-[11px] font-extrabold text-slate-700">
              {label}
            </p>

            <p className="text-[9px] text-slate-400">
              {file ? "Uploaded successfully" : "Image required"}
            </p>
          </div>
        </div>

        {file && (
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[8px] font-extrabold text-emerald-600">
            Done
          </span>
        )}
      </div>

      {!file ? (
        <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white px-3 py-5 text-center transition hover:border-purple-300 hover:bg-purple-50/40">
          <div className="mb-2 flex h-9 w-9 items-center justify-center rounded-lg bg-slate-50 text-purple-600 shadow-sm transition group-hover:scale-105">
            <Upload className="h-4 w-4" />
          </div>

          <span className="text-[11px] font-bold text-slate-700">
            Upload {label}
          </span>

          <span className="mt-1 text-[9px] text-slate-400">
            JPG / JPEG / PNG
          </span>

          <input
            type="file"
            accept="image/jpeg,image/jpg,image/png"
            onChange={onUpload}
            className="hidden"
          />
        </label>
      ) : (
        <SelectedFileRow
          file={file}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}

// ============================================================
// PDF SLOT
// ============================================================

function PdfUploadSlot({ file, onUpload, onRemove }) {
  return (
    <div
      className={`rounded-2xl border p-3 transition ${
        file
          ? "border-emerald-200 bg-emerald-50/50"
          : "border-slate-200 bg-slate-50/60"
      }`}
    >
      <div className="mb-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="flex h-7 w-7 items-center justify-center rounded-lg bg-white text-purple-600 shadow-sm">
            <FileText className="h-3.5 w-3.5" />
          </div>

          <div>
            <p className="text-[11px] font-extrabold text-slate-700">
              PDF Document
            </p>

            <p className="text-[9px] text-slate-400">
              {file ? "Uploaded successfully" : "1 PDF required"}
            </p>
          </div>
        </div>

        {file && (
          <span className="rounded-full bg-emerald-100 px-2 py-1 text-[8px] font-extrabold text-emerald-600">
            Done
          </span>
        )}
      </div>

      {!file ? (
        <label className="group flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-200 bg-white px-3 py-7 text-center transition hover:border-purple-300 hover:bg-purple-50/40">
          <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-slate-50 text-purple-600 shadow-sm transition group-hover:scale-105">
            <Upload className="h-4 w-4" />
          </div>

          <span className="text-[11px] font-bold text-slate-700">
            Upload PDF
          </span>

          <span className="mt-1 text-[9px] text-slate-400">
            PDF only
          </span>

          <span className="mt-1 text-[9px] text-slate-400">
            Maximum 10 MB
          </span>

          <input
            type="file"
            accept="application/pdf,.pdf"
            onChange={onUpload}
            className="hidden"
          />
        </label>
      ) : (
        <SelectedFileRow
          file={file}
          onRemove={onRemove}
        />
      )}
    </div>
  );
}

// ============================================================
// SELECTED FILE ROW
// ============================================================

function SelectedFileRow({ file, onRemove }) {
  return (
    <div className="flex items-center gap-2 rounded-xl border border-slate-100 bg-white p-2.5">
      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-50 text-purple-500 shadow-sm">
        {isPdfFile(file) ? (
          <FileText className="h-4 w-4" />
        ) : (
          <ImageIcon className="h-4 w-4" />
        )}
      </div>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[10px] font-semibold text-slate-700">
          {file.name}
        </p>

        <p className="mt-0.5 text-[9px] text-slate-400">
          {(file.size / (1024 * 1024)).toFixed(2)} MB
        </p>
      </div>

      <button
        type="button"
        onClick={onRemove}
        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-red-50 hover:text-red-500"
        aria-label={`Remove ${file.name}`}
        title="Remove file"
      >
        <Trash2 className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}