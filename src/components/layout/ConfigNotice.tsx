import { TriangleAlert } from "lucide-react";

export function ConfigNotice({ errors }: { errors: string[] }) {
  if (errors.length === 0) return null;

  return (
    <div
      role="alert"
      className="mb-6 rounded-xl border border-amber-400/30 bg-amber-400/10 px-4 py-3 text-sm text-amber-100"
    >
      <div className="flex items-start gap-3">
        <TriangleAlert className="mt-0.5 h-5 w-5 flex-none text-amber-300" aria-hidden="true" />
        <div className="space-y-1">
          <p className="font-semibold text-amber-50">Configuration required</p>
          <ul className="list-disc space-y-0.5 pl-4 text-amber-100/90">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
          <p className="text-amber-100/80">
            Copy <code className="rounded bg-black/30 px-1">.env.local.example</code> to{" "}
            <code className="rounded bg-black/30 px-1">.env.local</code>, fill in the values and
            restart the dev server. Authentication, uploads and playlists stay disabled until then.
          </p>
        </div>
      </div>
    </div>
  );
}
