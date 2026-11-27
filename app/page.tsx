import Link from "next/link";

export default function Home() {
  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center gap-6 p-6">
      <h1 className="text-center text-4xl font-bold">BolKeSeekho</h1>
      <p className="text-center text-lg">Learn by explaining aloud.</p>
      <Link className="rounded-xl bg-blue-700 p-5 text-center text-xl font-semibold text-white" href="/student">Student</Link>
      <Link className="rounded-xl bg-slate-800 p-5 text-center text-xl font-semibold text-white" href="/teacher">Teacher</Link>
    </main>
  );
}
