"use client";

import { useState, useEffect, useCallback, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/AppShell";
import type { PaperJSON, PaperTable } from "@/types/paper";

type Mode = "doi" | "library";

interface PaperListItem {
  id: string;
  title: string;
  status: string;
  doi: string | null;
  created_at: string;
}

function parseCsvToRows(csv: string): string[][] {
  const lines = csv.trim().split(/\r?\n/);
  return lines.map((line) => {
    const row: string[] = [];
    let current = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const c = line[i];
      if (c === '"') {
        inQuotes = !inQuotes;
      } else if ((c === "," && !inQuotes) || (c === "\t" && !inQuotes)) {
        row.push(current.trim());
        current = "";
      } else {
        current += c;
      }
    }
    row.push(current.trim());
    return row;
  });
}

function TableBlock({ table }: { table: PaperTable }) {
  const text = table.extracted_text_or_csv?.trim() ?? "";
  const looksLikeCsv = text.includes(",") || text.includes("\t");
  if (looksLikeCsv) {
    const rows = parseCsvToRows(text);
    if (rows.length === 0) {
      return <pre className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap overflow-x-auto">{text || "(empty)"}</pre>;
    }
    return (
      <div className="overflow-x-auto">
        <table className="min-w-full border border-neutral-300 dark:border-neutral-600 text-sm">
          <tbody>
            {rows.map((row, i) => (
              <tr key={i}>
                {row.map((cell, j) => (
                  <td key={j} className="border border-neutral-300 dark:border-neutral-600 px-2 py-1.5 text-neutral-900 dark:text-white">
                    {cell}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }
  return (
    <pre className="text-sm text-neutral-700 dark:text-neutral-300 whitespace-pre-wrap overflow-x-auto bg-neutral-50 dark:bg-neutral-800/50 p-3 rounded border border-neutral-200 dark:border-neutral-700">
      {text || "(empty)"}
    </pre>
  );
}

function extractKeyNumbers(paperJson: PaperJSON): string[] {
  const nums: string[] = [];
  const abstractChunks = paperJson.sections?.find((s) => /abstract|summary/i.test(s.heading))?.text_chunks ?? [];
  const text = abstractChunks.map((c) => c.text).join(" ");
  // Simple heuristic: numbers with % or "n=" or "p=" or "p <" etc.
  const pMatch = text.match(/p\s*[<>=]\s*[\d.]+|p\s*=\s*[\d.]+/gi);
  if (pMatch) nums.push(...pMatch.slice(0, 5));
  const nMatch = text.match(/\bn\s*=\s*\d+/gi);
  if (nMatch) nums.push(...nMatch.slice(0, 3));
  const pctMatch = text.match(/\d+(?:\.\d+)?\s*%/g);
  if (pctMatch) nums.push(...pctMatch.slice(0, 5));
  return Array.from(new Set(nums)).slice(0, 8);
}

function ExtractDataContent() {
  const searchParams = useSearchParams();
  const idFromUrl = searchParams.get("id");

  const [mode, setMode] = useState<Mode>("doi");
  const [doiInput, setDoiInput] = useState("");
  const [paperList, setPaperList] = useState<PaperListItem[]>([]);
  const [selectedPaperId, setSelectedPaperId] = useState<string | null>(idFromUrl);
  const [paperJson, setPaperJson] = useState<PaperJSON | null>(null);
  const [loadingDoi, setLoadingDoi] = useState(false);
  const [loadingList, setLoadingList] = useState(false);
  const [loadingPaper, setLoadingPaper] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pollingId, setPollingId] = useState<string | null>(null);

  const loadPaperJson = useCallback(async (id: string) => {
    setLoadingPaper(true);
    setError(null);
    try {
      const res = await fetch(`/api/papers/${id}/paper-json`);
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to load paper data.");
        setPaperJson(null);
        setLoadingPaper(false);
        return;
      }
      const json = (await res.json()) as PaperJSON;
      setPaperJson(json);
    } catch {
      setError("Network error.");
      setPaperJson(null);
    }
    setLoadingPaper(false);
  }, []);

  // Poll when we have a paper id from DOI flow (wait until parsed)
  useEffect(() => {
    if (!pollingId) return;
    const t = setInterval(async () => {
      try {
        const res = await fetch(`/api/papers/${pollingId}`);
        if (!res.ok) return;
        const data = await res.json();
        if (data.status === "parsed") {
          setPollingId(null);
          setSelectedPaperId(pollingId);
          loadPaperJson(pollingId);
          window.history.replaceState(null, "", `/extract-data?id=${pollingId}`);
          return;
        }
        if (data.status === "failed") {
          setPollingId(null);
          setError(data.failure_reason ?? "Processing failed.");
        }
      } catch {}
    }, 2000);
    return () => clearInterval(t);
  }, [pollingId, loadPaperJson]);

  // When selectedPaperId changes (e.g. from URL or after poll), load paper-json
  useEffect(() => {
    if (!selectedPaperId) {
      setPaperJson(null);
      return;
    }
    loadPaperJson(selectedPaperId);
  }, [selectedPaperId, loadPaperJson]);

  // Sync URL id to selection
  useEffect(() => {
    if (idFromUrl && idFromUrl !== selectedPaperId) {
      setSelectedPaperId(idFromUrl);
    }
  }, [idFromUrl]);

  const fetchLibrary = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const res = await fetch("/api/papers");
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error ?? "Failed to load library.");
        setLoadingList(false);
        return;
      }
      const list = (await res.json()) as PaperListItem[];
      setPaperList(Array.isArray(list) ? list : []);
    } catch {
      setError("Network error.");
      setPaperList([]);
    }
    setLoadingList(false);
  }, []);

  useEffect(() => {
    if (mode === "library") fetchLibrary();
  }, [mode, fetchLibrary]);

  const handleDoiSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const trimmed = doiInput.trim();
    if (!trimmed) return;
    setLoadingDoi(true);
    try {
      const res = await fetch("/api/papers/from-doi", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ doi: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 201 && data.paper_id) {
        setPollingId(data.paper_id);
        setSelectedPaperId(data.paper_id);
      } else if (res.status === 402 || data.code === "PAYWALLED") {
        setError(data.error ?? "No open-access copy found. Upload the PDF from Library.");
      } else if (res.status === 503 || data.code === "DB_UNAVAILABLE") {
        setError("Database unavailable. Start Postgres (docker compose up -d) or use Library to upload PDF.");
      } else {
        setError(data.error ?? "Failed to fetch paper.");
      }
    } catch {
      setError("Network error.");
    }
    setLoadingDoi(false);
  };

  const tables = paperJson?.tables ?? [];
  const keyNumbers = paperJson ? extractKeyNumbers(paperJson) : [];

  return (
    <AppShell>
      <div className="max-w-4xl mx-auto p-6">
        <h1 className="text-2xl font-bold text-neutral-900 dark:text-white mb-2">Extract Data</h1>
        <p className="text-sm text-neutral-600 dark:text-neutral-400 mb-6">
          Paste a DOI to fetch and parse a paper, or pick from your Library. View extracted tables and key numbers.
        </p>

        <div className="flex gap-2 mb-6">
          <button
            type="button"
            onClick={() => { setMode("doi"); setError(null); setSelectedPaperId(null); setPaperJson(null); setPollingId(null); }}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${mode === "doi" ? "bg-indigo-600 text-white" : "border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700"}`}
          >
            Paste DOI
          </button>
          <button
            type="button"
            onClick={() => { setMode("library"); setError(null); }}
            className={`rounded-xl px-4 py-2.5 text-sm font-medium ${mode === "library" ? "bg-indigo-600 text-white" : "border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700"}`}
          >
            Pick from Library
          </button>
        </div>

        {mode === "doi" && (
          <form onSubmit={handleDoiSubmit} className="mb-6">
            <div className="flex gap-2">
              <input
                type="text"
                value={doiInput}
                onChange={(e) => setDoiInput(e.target.value)}
                placeholder="e.g. 10.1128/mbio.01735-25"
                className="flex-1 rounded-xl border border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-4 py-2.5 text-neutral-900 dark:text-white placeholder-neutral-500 focus:ring-2 focus:ring-indigo-500"
              />
              <button
                type="submit"
                disabled={loadingDoi || !doiInput.trim()}
                className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-medium text-white hover:bg-indigo-700 disabled:opacity-50"
              >
                {loadingDoi ? "Fetching…" : "Fetch & parse"}
              </button>
            </div>
          </form>
        )}

        {mode === "library" && (
          <div className="mb-6">
            {loadingList ? (
              <p className="text-neutral-500 dark:text-neutral-400 text-sm">Loading library…</p>
            ) : paperList.length === 0 ? (
              <p className="text-neutral-500 dark:text-neutral-400 text-sm">No papers in library. Upload a PDF from the Library page or add one via DOI above.</p>
            ) : (
              <ul className="border border-neutral-200 dark:border-neutral-700 rounded-xl divide-y divide-neutral-200 dark:divide-neutral-700 bg-white dark:bg-neutral-900/80 overflow-hidden">
                {paperList.map((p) => (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => { setSelectedPaperId(p.id); setPaperJson(null); }}
                      className={`w-full text-left px-4 py-3 text-sm hover:bg-neutral-50 dark:hover:bg-neutral-800 ${selectedPaperId === p.id ? "bg-indigo-50 dark:bg-indigo-950/30 text-indigo-700 dark:text-indigo-300" : "text-neutral-900 dark:text-white"}`}
                    >
                      <span className="font-medium">{p.title}</span>
                      {p.doi && <span className="text-neutral-500 dark:text-neutral-400 ml-2">({p.doi})</span>}
                      <span className="text-neutral-400 dark:text-neutral-500 ml-2">— {p.status}</span>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {error && (
          <div className="mb-6 rounded-lg border border-red-200 dark:border-red-800 bg-red-50 dark:bg-red-950/30 px-4 py-3 text-sm text-red-800 dark:text-red-200" role="alert">
            {error}
          </div>
        )}

        {pollingId && (
          <p className="mb-6 text-sm text-amber-700 dark:text-amber-400">
            Parsing paper… This may take a moment. Don’t leave the page.
          </p>
        )}

        {loadingPaper && selectedPaperId && !paperJson && !pollingId && (
          <p className="text-neutral-500 dark:text-neutral-400 text-sm">Loading paper data…</p>
        )}

        {paperJson && selectedPaperId && !loadingPaper && (
          <div className="space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-neutral-900 dark:text-white mb-1">{paperJson.metadata?.title ?? "Untitled"}</h2>
              {paperJson.metadata?.authors?.length && (
                <p className="text-sm text-neutral-600 dark:text-neutral-400">{paperJson.metadata.authors.join(", ")}</p>
              )}
            </div>

            {keyNumbers.length > 0 && (
              <div>
                <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-2">Key numbers (from abstract)</h3>
                <ul className="flex flex-wrap gap-2">
                  {keyNumbers.map((n, i) => (
                    <li key={i} className="rounded-lg bg-neutral-100 dark:bg-neutral-800 px-2 py-1 text-sm text-neutral-800 dark:text-neutral-200">
                      {n}
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {tables.length === 0 ? (
              <p className="text-sm text-neutral-500 dark:text-neutral-400">No tables extracted from this paper.</p>
            ) : (
              <div className="space-y-6">
                <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-300">Tables</h3>
                {tables.map((table) => (
                  <div key={table.table_id} className="rounded-xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-900/80 p-4">
                    <p className="text-sm font-medium text-neutral-900 dark:text-white mb-2">{table.caption || table.table_id}</p>
                    <TableBlock table={table} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function ExtractDataPage() {
  return (
    <Suspense fallback={
      <AppShell>
        <div className="max-w-4xl mx-auto p-6">
          <p className="text-neutral-500 dark:text-neutral-400">Loading…</p>
        </div>
      </AppShell>
    }>
      <ExtractDataContent />
    </Suspense>
  );
}
