/** Shared layout for IPO Bell's text pages. Each section is a heading and its paragraphs. */
export function LegalPage({ title, updated, sections }: { title: string; updated?: string; sections: [string, string[]][] }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
      {updated && <p className="mt-2! text-sm text-gray-500">Last updated: {updated}</p>}
      {sections.length > 12 && (
        <nav aria-label="On this page" className="mt-8 rounded-xl border border-gray-200 p-4">
          <ol className="grid gap-x-6 gap-y-2 text-sm text-gray-700 sm:grid-cols-2">
            {sections.map(([heading], i) => <li key={heading}><a href={`#s${i + 1}`} className="hover:underline">{i + 1}. {heading}</a></li>)}
          </ol>
        </nav>
      )}
      {sections.map(([heading, paragraphs], i) => (
        <section key={heading} id={`s${i + 1}`} className="mt-8 scroll-mt-6">
          <h2 className="text-xl! font-bold">{heading}</h2>
          {paragraphs.map((p) => <p key={p} className="mt-3! leading-7 text-gray-700">{p}</p>)}
        </section>
      ))}
    </main>
  );
}
