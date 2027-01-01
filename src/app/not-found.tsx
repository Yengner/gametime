import Link from "next/link";

export default function NotFound() {
  return (
    <>
      <h1 className="mb-4 font-display text-3xl uppercase tracking-wide">Page not found</h1>
      <Link href="/" className="inline-flex min-h-11 items-center text-sm font-medium text-lime-300">
        All games
      </Link>
    </>
  );
}
