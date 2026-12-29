"use client";

import { FormEvent, useState } from "react";
import { Star } from "lucide-react";

export function ReviewForm({ productId }: { productId: string }) {
  const [rating, setRating] = useState(0);
  const [state, setState] = useState<{ busy?: boolean; done?: boolean; error?: string }>({});

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    setState({ busy: true });
    try {
      const response = await fetch("/api/v1/reviews", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId, rating, content: data.get("content") }) });
      const json = await response.json();
      if (!response.ok) throw new Error(json.error?.message);
      setState({ done: true });
    } catch (error) {
      setState({ error: error instanceof Error && error.message ? error.message : "Your review wasn't sent. Try again." });
    }
  }

  if (state.done) return <p role="status" className="rounded-md bg-enkays-50 p-3 text-sm">Review sent. It will appear here once Enkays approves it.</p>;

  return (
    <form onSubmit={submit} className="space-y-3">
      <fieldset>
        <legend className="text-sm font-bold">Your rating</legend>
        <div className="mt-1 flex">
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} className="cursor-pointer rounded p-1 has-[:focus-visible]:outline has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-palm-500">
              <input type="radio" name="rating" className="sr-only" checked={rating === n} onChange={() => setRating(n)} />
              <span className="sr-only">{n} stars</span>
              <Star size={26} aria-hidden className={n <= rating ? "fill-garri-400 text-garri-400" : "text-ink-300"} />
            </label>
          ))}
        </div>
      </fieldset>
      <label className="block text-sm font-bold">Your review
        <textarea name="content" required minLength={10} maxLength={3000} rows={3} className="field mt-1 font-normal" />
      </label>
      {state.error && <p role="alert" className="text-sm text-red-700">{state.error}</p>}
      <button disabled={state.busy || rating === 0} className="btn-green">{state.busy ? "Sending…" : "Send review"}</button>
    </form>
  );
}
