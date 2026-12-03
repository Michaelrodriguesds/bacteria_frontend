import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Info { passos: string[]; tabela: { resets: string; abate: number; custo: number; pontos: number }[] }

export default function ComoResetar() {
  const [d, setD] = useState<Info | null>(null);
  useEffect(() => { api<Info>("/como-resetar").then(setD).catch(() => {}); }, []);
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="card">
        <h1 className="text-2xl font-bold">Como resetar</h1>
        <ol className="mt-4 list-decimal pl-5 flex flex-col gap-2 text-[#cfe6e2]">{d?.passos.map((p) => <li key={p}>{p}</li>)}</ol>
      </section>
      <section className="card">
        <div className="rotulo">Tabela de resets</div>
        <table className="w-full mt-3 text-sm mono">
          <thead className="text-suave text-left"><tr><th className="py-1">Resets</th><th>Abate</th><th>Custo</th><th>Pontos</th></tr></thead>
          <tbody>{d?.tabela.map((t) => <tr key={t.resets} className="border-t border-borda"><td className="py-2">{t.resets}</td><td>{t.abate}+</td><td>{t.custo}</td><td className="text-teal">{t.pontos}</td></tr>)}</tbody>
        </table>
        <p className="mt-3 text-xs text-suave">Abate = pontos de abate necessários (sobe 20 a cada reset). Custo em nutrientes, que caem dos bichos.</p>
      </section>
    </div>
  );
}
