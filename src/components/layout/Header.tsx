/* eslint-disable @next/next/no-img-element */

/**
 * Brand header with Advantage Solutions logo.
 * Green 4 background, cream text per brand guidelines.
 * Uses reversed (light) logo on dark background.
 */
export function Header() {
  return (
    <header className="bg-adv-green-4 px-6 py-3 flex items-center justify-between h-16 shadow-lg">
      <div className="flex items-center gap-4">
        <img
          src="/logo-light.png"
          alt="Advantage Solutions"
          height={32}
          className="h-8 w-auto"
        />
      </div>
      <div className="flex items-center gap-3">
        <div className="hidden md:block h-8 w-px bg-adv-green-3 opacity-40" />
        <h1 className="text-cream text-sm font-semibold tracking-wide uppercase">
          Coverage &amp; Revenue Dashboard
        </h1>
      </div>
    </header>
  );
}
