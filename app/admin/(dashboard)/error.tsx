"use client";

export default function AdminError({ reset }: { reset: () => void }) {
  return (
    <div className="panel p-6">
      <h1 className="text-xl font-extrabold">That didn&apos;t work</h1>
      <p className="mt-1 text-sm text-ink-500">The page or action failed. Try again, or sign out and back in if it keeps happening.</p>
      <button onClick={reset} className="btn-green mt-4">Try again</button>
    </div>
  );
}
