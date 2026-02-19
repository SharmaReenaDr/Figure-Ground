"use client";

import { useState, useEffect, useCallback } from "react";

const MAX_FILE_MB = 100;

interface UploadFormProps {
  initialDoi?: string;
  onSuccess: (paperId: string) => void;
  onUploadStart?: () => void;
  disabled?: boolean;
}

function normalizeDoiInput(value: string): string {
  let s = value.trim();
  const doiOrgMatch = s.match(/^https?:\/\/doi\.org\/(.+)$/i);
  if (doiOrgMatch) s = doiOrgMatch[1];
  return s.replace(/^doi:\s*/i, "").trim();
}

export function UploadForm({
  initialDoi = "",
  onSuccess,
  onUploadStart,
  disabled = false,
}: UploadFormProps) {
  const [doi, setDoi] = useState("");
  const [file, setFile] = useState<File | null>(null);
  const [loading, setLoading] = useState(false);
  const [fetchDoiLoading, setFetchDoiLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState(false);

  useEffect(() => {
    if (initialDoi) setDoi(normalizeDoiInput(initialDoi));
  }, [initialDoi]);

  const validateFile = useCallback((f: File) => {
    if (f.type !== "application/pdf") {
      setError("Please select a PDF file.");
      return false;
    }
    if (f.size > MAX_FILE_MB * 1024 * 1024) {
      setError(`Max. ${MAX_FILE_MB} MB per file.`);
      return false;
    }
    setError(null);
    return true;
  }, []);

  const handleFile = useCallback(
    (f: File | null) => {
      if (!f) {
        setFile(null);
        setError(null);
        return;
      }
      if (validateFile(f)) setFile(f);
    },
    [validateFile]
  );

  const handleFetchFromDoi = async () => {
    const trimmed = normalizeDoiInput(doi);
    if (!trimmed) {
      setError("Enter a DOI to fetch.");
      return;
    }
    setError(null);
    setFetchDoiLoading(true);
    try {
      const res = await fetch("/api/papers/from-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      const id = data.paper_id ?? data.id;
      if (res.status === 201 && id) {
        window.location.replace(`/paper/${id}/process`);
        return;
      }
      if (res.status === 402 || data.code === "PAYWALLED") {
        setError(data.error ?? "No open-access copy. Upload the PDF instead.");
        return;
      }
      setError(data.error ?? "Failed to fetch from DOI.");
    } catch {
      setError("Network error.");
    } finally {
      setFetchDoiLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file) {
      setError("Please select or drop a PDF file.");
      return;
    }
    setError(null);
    setLoading(true);
    onUploadStart?.();
    try {
      const formData = new FormData();
      if (doi.trim()) formData.set("doi", normalizeDoiInput(doi));
      formData.set("file", file);
      const res = await fetch("/api/papers", {
        method: "POST",
        body: formData,
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || (res.status === 503 ? "Service unavailable. Is Postgres running?" : "Upload failed"));
        return;
      }
      const id = data.paper_id ?? data.id;
      if (id) {
        window.location.replace(`/paper/${id}/process`);
        return;
      }
      setError("Upload succeeded but no paper id returned. Try opening the paper from Recent files below.");
    } catch (e) {
      setError("Network error. Is the dev server running?");
    } finally {
      setLoading(false);
    }
  };

  const hasDoi = !!normalizeDoiInput(doi);

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Optional DOI - collapse when focus on PDF */}
      <div>
        <label className="block text-sm font-medium text-neutral-600 dark:text-neutral-400 mb-1">
          DOI (optional — for tagging, or fetch OA paper)
        </label>
        <input
          type="text"
          value={doi}
          onChange={(e) => setDoi(e.target.value)}
          placeholder="10.1234/example or https://doi.org/10.1234/example"
          className="w-full rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-900 px-4 py-2.5 text-sm text-neutral-900 dark:text-white placeholder-neutral-500"
        />
      </div>
      {hasDoi && !file && (
        <button
          type="button"
          onClick={handleFetchFromDoi}
          disabled={fetchDoiLoading || disabled}
          className="rounded-xl border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700 disabled:opacity-50"
        >
          {fetchDoiLoading ? "Fetching…" : "Fetch from DOI (open access only)"}
        </button>
      )}

      {/* Drag-and-drop zone - reference style */}
      <div>
        <label className="block text-sm font-medium text-neutral-600 dark:text-neutral-400 mb-2">
          Or upload PDF file
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            e.stopPropagation();
            setDragOver(true);
          }}
          onDragLeave={(e) => {
            e.preventDefault();
            setDragOver(false);
          }}
          onDrop={(e) => {
            e.preventDefault();
            setDragOver(false);
            const f = e.dataTransfer.files?.[0];
            if (f) handleFile(f);
          }}
          className={`
            relative rounded-2xl border-2 border-dashed p-10 md:p-14 text-center transition-all
            ${dragOver ? "border-orange-500 bg-orange-50/50 dark:bg-orange-950/20" : "border-neutral-300 dark:border-neutral-600 bg-neutral-50/50 dark:bg-neutral-900/30"}
            ${disabled ? "opacity-60 pointer-events-none" : ""}
          `}
        >
          <input
            type="file"
            accept="application/pdf"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
          />
          <div className="pointer-events-none flex flex-col items-center gap-3">
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-neutral-200/80 dark:bg-neutral-700/80 text-neutral-500 dark:text-neutral-400">
              <svg className="h-10 w-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 12h6M9 16h6" />
              </svg>
            </div>
            <p className="text-base font-medium text-neutral-700 dark:text-neutral-200">
              Drag and drop PDF files here, or click to browse
            </p>
            <p className="text-sm text-neutral-500 dark:text-neutral-400">Max. {MAX_FILE_MB} MB per file</p>
            {file && (
              <p className="text-sm font-medium text-indigo-600 dark:text-indigo-400">
                Selected: {file.name}
              </p>
            )}
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-xl border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200" role="alert">
          {error}
        </div>
      )}

      <button
        type="submit"
        disabled={loading || !file || disabled}
        className="w-full flex items-center justify-center gap-2 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-medium py-3.5 px-6 disabled:opacity-50 disabled:pointer-events-none transition-colors"
      >
        {loading ? (
          <>
            <span className="h-4 w-4 rounded-full border-2 border-white border-t-transparent animate-spin" />
            Uploading… taking you to progress
          </>
        ) : (
          <>
            <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" />
            </svg>
            Upload PDF and open
          </>
        )}
      </button>

      <p className="text-center text-sm text-neutral-500 dark:text-neutral-400">
        or{" "}
        <button type="button" disabled className="cursor-not-allowed text-neutral-400 dark:text-neutral-500 underline decoration-dashed">
          Import from Zotero
        </button>{" "}
        <span className="text-xs">(coming soon)</span>
      </p>
    </form>
  );
}
