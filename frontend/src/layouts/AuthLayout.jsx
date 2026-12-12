export function AuthLayout({ title, description, eyebrow, footer, children }) {
  return (
    <main className="grid min-h-[calc(100svh-7rem)] bg-paper text-ink lg:grid-cols-[minmax(0,1fr)_minmax(24rem,0.9fr)]">
      <section
        aria-labelledby="auth-page-title"
        className="flex items-center justify-center px-5 py-10 sm:px-10 sm:py-14 lg:px-14 xl:px-20"
      >
        <div className="w-full max-w-[34rem]">
          <p className="text-sm font-medium tracking-[0.12em] text-muted-ink">{eyebrow}</p>
          <h1
            className="mt-5 text-4xl font-semibold leading-[1.08] tracking-tight text-ink sm:text-5xl"
            id="auth-page-title"
          >
            {title}
          </h1>
          <p className="mt-4 max-w-xl text-base leading-relaxed text-muted-ink sm:text-lg">
            {description}
          </p>
          {children}
          <footer className="mt-8 border-t border-rule pt-5 text-sm text-muted-ink">
            {footer}
          </footer>
        </div>
      </section>

      <aside
        aria-label="Fora event inspiration"
        className="relative isolate flex min-h-72 flex-col overflow-hidden bg-[#30223a] px-6 py-8 text-paper sm:min-h-80 sm:px-10 sm:py-10 lg:min-h-full lg:px-14 lg:py-14"
      >
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <div className="absolute -right-28 -top-40 size-[34rem] rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-24 size-[25rem] rounded-full border border-white/10" />
          <div className="absolute right-8 -top-8 size-[16rem] rounded-full border border-white/10" />
          <div className="absolute bottom-0 left-0 h-px w-full bg-white/15" />
        </div>

        <div className="relative mx-auto flex w-full max-w-lg flex-1 flex-col justify-center py-6 lg:py-12">
          <div aria-hidden="true" className="relative mx-auto mb-10 grid aspect-square w-48 place-items-center sm:w-56 lg:w-64">
            <div className="absolute inset-0 rounded-full border border-white/20" />
            <div className="absolute inset-5 rounded-full border border-white/20" />
            <div className="absolute inset-10 rounded-full border border-white/20" />
            <span className="text-6xl font-light text-[#c7a9df] sm:text-7xl">✳</span>
          </div>
          <p className="text-sm font-medium tracking-[0.12em] text-[#d9c6e7]">FORA / OPEN INVITATION</p>
          <p className="mt-4 max-w-md text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Make room for what moves you.
          </p>
          <p className="mt-4 max-w-md text-base leading-relaxed text-white/75 sm:text-lg">
            Find the rooms, stages, and ideas worth leaving home for.
          </p>
        </div>
      </aside>
    </main>
  );
}
