"use client";

import { useState, useCallback, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { UploadForm } from "./UploadForm";
import { PaperWorkspace } from "./PaperWorkspace";
import type { PaperJSON } from "@/types/paper";

type BackendStatus = "unknown" | "ok" | "degraded";

interface PaperListItem {
  id: string;
  title: string;
  status: string;
  doi: string | null;
  created_at: string;
}

function WorkspaceContentInner() {
  const searchParams = useSearchParams();
  const initialDoi = searchParams.get("doi") ?? "";
  const [paperId, setPaperId] = useState<string | null>(null);
  const [paperJson, setPaperJson] = useState<PaperJSON | null>(null);
  const [paperStatus, setPaperStatus] = useState<string>("");
  const [polling, setPolling] = useState(false);
  const [backendStatus, setBackendStatus] = useState<BackendStatus>("unknown");
  const [loadError, setLoadError] = useState<string | null>(null);
  const [paperList, setPaperList] = useState<PaperListItem[]>([]);
  const [listLoading, setListLoading] = useState(false);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((d) => setBackendStatus(d.db === "connected" ? "ok" : "degraded"))
      .catch(() => setBackendStatus("degraded"));
  }, []);

  const fetchPapers = useCallback(async () => {
    setListLoading(true);
    try {
      const res = await fetch("/api/papers");
      if (res.ok) {
        const list = (await res.json()) as PaperListItem[];
        setPaperList(Array.isArray(list) ? list : []);
      }
    } catch {
      setPaperList([]);
    }
    setListLoading(false);
  }, []);

  useEffect(() => {
    fetchPapers();
  }, [fetchPapers]);

  const loadPaper = useCallback(async (id: string) => {
    setPaperId(id);
    setLoadError(null);
    try {
      const metaRes = await fetch(`/api/papers/${id}`);
      if (!metaRes.ok) {
        if (metaRes.status === 404) {
          setLoadError("Paper not found. It may have been deleted.");
          setPaperId(null);
          return;
        }
        setLoadError("Failed to load paper. Try again or upload a new paper.");
        const meta = await metaRes.json().catch(() => ({}));
        setPaperStatus("failed");
        if (meta.failure_reason) setLoadError(meta.failure_reason);
        return;
      }
      const meta = await metaRes.json();
      setPaperStatus(meta.status ?? "");

      const jsonRes = await fetch(`/api/papers/${id}/paper-json`);
      if (jsonRes.ok) {
        const json = (await jsonRes.json()) as PaperJSON;
        setPaperJson(json);
      } else {
        setPaperJson(null);
        const errData = await jsonRes.json().catch(() => ({}));
        if (meta.status === "failed" && meta.failure_reason) {
          setLoadError(meta.failure_reason);
        } else {
          setLoadError(errData.error || "Failed to load paper content. Try again.");
        }
      }
    } catch (e) {
      console.error(e);
      setLoadError("Network error. Is the dev server running?");
      setPaperStatus("failed");
    }
  }, []);

  useEffect(() => {
    if (!paperId || paperStatus === "parsed" || paperStatus === "failed") {
      if (polling) setPolling(false);
      return;
    }
    if (paperStatus === "parsing" || paperStatus === "uploaded") {
      setPolling(true);
    }
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/papers/${paperId}`);
        if (!res.ok) return;
        const meta = await res.json();
        setPaperStatus(meta.status ?? "");
        if (meta.status === "parsed" && meta.paper_json_object_key) {
          const j = await fetch(`/api/papers/${paperId}/paper-json`);
          if (j.ok) setPaperJson((await j.json()) as PaperJSON);
        }
      } catch {}
    }, 2000);
    return () => clearInterval(t);
  }, [paperId, paperStatus, polling]);

  const onUploadSuccess = useCallback(
    (id: string) => {
      setPaperStatus("uploaded");
      loadPaper(id);
      fetchPapers();
    },
    [loadPaper, fetchPapers]
  );

  if (paperId) {
    return (
      <div className="space-y-4">
        {loadError && (
          <div
            className="rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/40 px-4 py-3 text-sm text-red-800 dark:text-red-200 flex items-center justify-between gap-2"
            role="alert"
          >
            <span>{loadError}</span>
            <button
              type="button"
              onClick={() => {
                setLoadError(null);
                loadPaper(paperId);
              }}
              className="text-xs font-medium underline shrink-0"
            >
              Retry
            </button>
          </div>
        )}
        <PaperWorkspace
          paperId={paperId}
          paperJson={paperJson}
          paperStatus={paperStatus}
          loadError={loadError}
          onNewPaper={() => {
            setPaperId(null);
            setPaperJson(null);
            setPaperStatus("");
            setLoadError(null);
          }}
          onRefetch={() => loadPaper(paperId)}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-1 min-h-0">
      {/* Left panel - reference: Personal, All files, Import from Zotero, Folders; Shared Libraries */}
      <aside className="w-56 shrink-0 border-r border-neutral-200 dark:border-neutral-800 pr-4">
        <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">
          Personal
        </h3>
        <ul className="space-y-0.5">
          <li>
            <button
              type="button"
              onClick={() => setPaperId(null)}
              className="w-full flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium text-orange-600 dark:text-orange-400 bg-orange-50 dark:bg-orange-950/40"
            >
              <svg className="h-4 w-4 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              All files
            </button>
          </li>
          <li>
            <span className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-neutral-400 dark:text-neutral-500 cursor-not-allowed">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" /></svg>
              Import from Zotero
            </span>
            <span className="ml-5 text-xs text-neutral-400">(soon)</span>
          </li>
          <li>
            <span className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm text-neutral-600 dark:text-neutral-400">
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
              </svg>
              Folders (0)
            </span>
          </li>
        </ul>
        <h3 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mt-6 mb-3">
          Shared Libraries
        </h3>
        <button
          type="button"
          disabled
          className="w-full flex items-center justify-center gap-2 rounded-lg border-2 border-dashed border-neutral-300 dark:border-neutral-600 px-3 py-2.5 text-sm font-medium text-neutral-500 dark:text-neutral-400"
        >
          + New Shared Library
        </button>
      </aside>

      {/* Right panel - My Library: upload zone + recent files */}
      <div className="flex-1 min-w-0 pl-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">My Library</h1>
        {backendStatus === "degraded" && (
          <div
            className="rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/40 px-4 py-3 text-sm text-amber-800 dark:text-amber-200 mb-6"
            role="alert"
          >
            <strong>Database unavailable.</strong> Run <code className="bg-amber-100 dark:bg-amber-900/50 px-1 rounded">docker compose up -d</code> then retry.
          </div>
        )}

        <div className="max-w-2xl">
          <UploadForm
            initialDoi={initialDoi}
            onSuccess={onUploadSuccess}
            disabled={backendStatus === "degraded"}
          />
        </div>

        {paperList.length > 0 && (
          <div className="mt-10">
            <h2 className="text-sm font-semibold text-neutral-700 dark:text-neutral-300 mb-3">Recent files</h2>
            <ul className="border border-neutral-200 dark:border-neutral-700 rounded-xl divide-y divide-neutral-200 dark:divide-neutral-700 bg-white dark:bg-neutral-900/50 overflow-hidden">
              {paperList.slice(0, 10).map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => loadPaper(p.id)}
                    className="w-full text-left px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800/50 flex items-center justify-between gap-2"
                  >
                    <span className="font-medium text-neutral-900 dark:text-white truncate">
                      {p.title || "Untitled"}
                    </span>
                    <span className="shrink-0 text-xs text-neutral-500 dark:text-neutral-400">{p.status}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}

export function WorkspaceContent() {
  return (
    <Suspense
      fallback={
        <div className="flex items-center justify-center py-12">
          <div className="h-8 w-8 rounded-full border-2 border-indigo-500 border-t-transparent animate-spin" />
        </div>
      }
    >
      <WorkspaceContentInner />
    </Suspense>
  );
}
