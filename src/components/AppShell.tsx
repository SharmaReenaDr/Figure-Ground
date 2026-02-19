"use client";

import Link from "next/link";
import { SIDEBAR_FEATURES } from "@/config/navigation";
import { NavIcons } from "./NavIcons";

/** One place for brand: header only. One place for Login/Sign up: header only. Sidebar from config. */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen flex flex-col bg-neutral-50 dark:bg-neutral-950">
      <header className="shrink-0 border-b border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900 px-4 md:px-6 py-3 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2 font-bold text-lg text-neutral-900 dark:text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white text-sm font-bold">FG</span>
          FigureGround
        </Link>
        <nav className="flex items-center gap-4 md:gap-6 text-sm">
          <Link href="/" className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white">Solutions</Link>
          <Link href="/" className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white">Login</Link>
          <Link href="/workspace" className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-medium text-white hover:bg-orange-600">Sign up for free</Link>
          <Link href="/" className="text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white">Pricing</Link>
        </nav>
      </header>

      <div className="flex flex-1 min-h-0">
        <aside className="w-60 shrink-0 border-r border-neutral-200 dark:border-neutral-800 flex flex-col bg-white dark:bg-neutral-900">
          <div className="p-3 border-b border-neutral-200 dark:border-neutral-800">
            <Link
              href="/workspace"
              className="flex items-center justify-center gap-2 w-full rounded-lg border-2 border-neutral-300 dark:border-neutral-600 bg-white dark:bg-neutral-800 px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-200 hover:bg-neutral-50 dark:hover:bg-neutral-700"
            >
              <PlusIcon className="h-4 w-4" />
              New paper
            </Link>
          </div>
          <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
            {SIDEBAR_FEATURES.map((item) => {
              const Icon = NavIcons[item.id as keyof typeof NavIcons] ?? NavIcons.home;
              const isSoon = item.status === "soon";
              if (isSoon) {
                return (
                  <span
                    key={item.id}
                    className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm text-neutral-400 dark:text-neutral-500"
                  >
                    <Icon className="h-5 w-5 shrink-0" />
                    {item.label}
                    <span className="text-xs">(soon)</span>
                  </span>
                );
              }
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-neutral-700 dark:text-neutral-300 hover:bg-neutral-100 dark:hover:bg-neutral-800"
                >
                  <Icon className="h-5 w-5 shrink-0" />
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <div className="p-3 border-t border-neutral-200 dark:border-neutral-800">
            <p className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
              <span className="text-amber-500">⚠</span> Log in to check your chat history and access library
            </p>
            <Link href="/" className="mt-2 inline-block text-sm font-medium text-indigo-600 dark:text-indigo-400 hover:underline">Log in</Link>
          </div>
        </aside>

        <main className="flex-1 min-w-0 overflow-auto">{children}</main>
      </div>
    </div>
  );
}

function PlusIcon({ className }: { className?: string }) {
  return <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>;
}
