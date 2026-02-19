import Link from "next/link";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center gap-4 px-4 bg-fluid">
      <h1 className="text-2xl font-bold">Page not found</h1>
      <p className="text-neutral-600 dark:text-neutral-400 text-sm">
        The page you’re looking for doesn’t exist or was moved.
      </p>
      <Link
        href="/"
        className="rounded bg-neutral-900 dark:bg-neutral-100 text-white dark:text-neutral-900 px-4 py-2 text-sm font-medium"
      >
        Back to home
      </Link>
    </div>
  );
}
