import Link from "next/link";
import { getCategories } from "@/lib/shop";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const categories = await getCategories();
  return (
    <>
      <h1 className="text-2xl font-extrabold">Categories</h1>
      {categories.length === 0 ? (
        <p className="panel mt-4 p-8 text-center text-ink-500">No categories yet.</p>
      ) : (
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((c) => (
            <li key={c.id} className="panel p-4">
              <Link href={`/?category=${encodeURIComponent(c.slug)}`} className="block">
                <span className="font-display text-lg font-extrabold hover:text-enkays-700">{c.name}</span>
                {c.description && <span className="mt-1 block text-sm text-ink-500">{c.description}</span>}
              </Link>
              {c.children.length > 0 && (
                <div className="mt-3 flex flex-wrap gap-2">
                  {c.children.map((child) => <Link key={child.id} href={`/?category=${encodeURIComponent(child.slug)}`} className="rounded-full bg-enkays-50 px-3 py-1 text-sm">{child.name}</Link>)}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
