import Link from 'next/link';

export default function NotFound() {
  return (
    <main id="contenido" className="mx-auto flex min-h-dvh max-w-lg flex-col items-center justify-center gap-4 px-6 text-center">
      <p className="text-sm font-semibold uppercase tracking-wide text-[var(--nuna-caramel-dark)]">404</p>
      <h1 className="text-2xl font-bold">Página no encontrada</h1>
      <p className="text-sm text-stone-700">La página que buscas no existe o cambió de lugar.</p>
      <Link
        href="/"
        className="rounded-lg bg-[var(--nuna-espresso)] px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800"
      >
        Volver al menú
      </Link>
    </main>
  );
}
