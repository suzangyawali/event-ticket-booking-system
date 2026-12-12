export function AuthForm({
  isRegister,
  busy,
  error,
  message,
  onSubmit,
}) {
  async function handleSubmit(event) {
    event.preventDefault();
    const formElement = event.currentTarget;
    const values = Object.fromEntries(new FormData(formElement).entries());
    await onSubmit(values, formElement);
  }

  return (
    <form
      aria-label={isRegister ? "Create account" : "Sign in"}
      className="mt-8 grid gap-5 sm:gap-6"
      onSubmit={handleSubmit}
    >
      {isRegister && (
        <label className="grid gap-2 text-sm font-medium text-ink">
          <span>Your name</span>
          <input
            autoComplete="name"
            className="min-h-12 w-full rounded-sm border border-rule bg-white px-4 text-base text-ink placeholder:text-muted-ink/70 focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple"
            name="name"
            placeholder="Your name"
            required
          />
        </label>
      )}
      <label className="grid gap-2 text-sm font-medium text-ink">
        <span>Email address</span>
        <input
          autoComplete="email"
          className="min-h-12 w-full rounded-sm border border-rule bg-white px-4 text-base text-ink placeholder:text-muted-ink/70 focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple"
          name="email"
          placeholder="you@example.com"
          required
          type="email"
        />
      </label>
      <label className="grid gap-2 text-sm font-medium text-ink">
        <span>Password</span>
        <input
          autoComplete={isRegister ? "new-password" : "current-password"}
          className="min-h-12 w-full rounded-sm border border-rule bg-white px-4 text-base text-ink placeholder:text-muted-ink/70 focus:border-fora-purple focus:outline-2 focus:outline-offset-2 focus:outline-fora-purple"
          minLength={isRegister ? 8 : undefined}
          name="password"
          placeholder={isRegister ? "At least 8 characters" : "Enter your password"}
          required
          type="password"
        />
      </label>
      {message && (
        <p className="border-y border-rule py-3 text-sm text-fora-purple" role="status">
          {message}
        </p>
      )}
      {error && (
        <p className="border-y border-red-200 py-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}
      <button
        className="mt-1 inline-flex min-h-12 w-full items-center justify-center bg-fora-purple px-5 py-3 text-base font-medium text-white transition-colors hover:bg-[#65358f] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-fora-purple disabled:cursor-wait disabled:opacity-60 motion-reduce:transition-none"
        disabled={busy}
        type="submit"
      >
        {busy ? "Please wait…" : isRegister ? "Create my account" : "Sign in"}
      </button>
    </form>
  );
}
