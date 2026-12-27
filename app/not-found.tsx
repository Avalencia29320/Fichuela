import Link from "next/link";

export default function NoEncontrada() {
  return (
    <main className="acceso">
      <h1>Esta página no existe</h1>
      <p>
        <Link href="/">Volver a la portada</Link>
      </p>
    </main>
  );
}
