import { TableDebugClient } from "./TableDebugClient";

export default function TablePage() {
  return (
    <main className="min-h-screen p-4 flex flex-col items-center gap-4 bg-zinc-100 dark:bg-zinc-900 md:flex-row md:items-start md:justify-center md:gap-6">
      <h1 className="sr-only">Hokm Table</h1>
      <TableDebugClient />
    </main>
  );
}
