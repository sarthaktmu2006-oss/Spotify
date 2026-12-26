import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-4 text-center">
      <p className="text-sm font-semibold uppercase tracking-[0.2em] text-accent">404</p>
      <h1 className="text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
        This page skipped the beat
      </h1>
      <p className="max-w-md text-sm text-secondary">
        We could not find the page you were looking for. Head back home and keep the music playing.
      </p>
      <Link
        href="/"
        className="inline-flex h-11 items-center rounded-full bg-accent px-5 text-sm font-bold text-black transition hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 focus-visible:ring-offset-black"
      >
        Back to home
      </Link>
    </div>
  );
}
