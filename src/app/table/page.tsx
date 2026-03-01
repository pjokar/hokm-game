import { HokmTableCanvas } from "./HokmTableCanvas";

export default function TablePage() {
  return (
    <main className="min-h-screen p-4 flex flex-col items-center justify-center bg-zinc-100 dark:bg-zinc-900">
      <h1 className="sr-only">Hokm Table</h1>
      <HokmTableCanvas />
    </main>
  );
}
