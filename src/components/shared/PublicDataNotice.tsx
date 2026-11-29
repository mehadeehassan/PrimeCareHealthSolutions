export function PublicDataNotice({
  title,
  description,
  retryLabel,
}: {
  title: string;
  description: string;
  retryLabel: string;
}) {
  return (
    <aside
      role="alert"
      className="mx-auto my-4 w-full max-w-7xl rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-amber-950"
    >
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-1 text-sm leading-6">{description}</p>
      <a
        href=""
        className="mt-2 inline-flex min-h-10 items-center font-semibold underline underline-offset-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-800"
      >
        {retryLabel}
      </a>
    </aside>
  );
}
