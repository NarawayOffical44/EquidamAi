/** Shared layout for Finno8's text pages. Each section is a heading and its paragraphs. */
export function LegalPage({ title, updated, sections }: { title: string; updated?: string; sections: [string, string[]][] }) {
  return (
    <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <h1 className="text-3xl font-black sm:text-4xl">{title}</h1>
      {updated && <p className="mt-2! text-sm text-gray-500">Last updated: {updated}</p>}
      {sections.map(([heading, paragraphs]) => (
        <section key={heading} className="mt-8">
          <h2 className="text-xl! font-bold">{heading}</h2>
          {paragraphs.map((p) => <p key={p} className="mt-3! leading-7 text-gray-700">{p}</p>)}
        </section>
      ))}
    </main>
  );
}
