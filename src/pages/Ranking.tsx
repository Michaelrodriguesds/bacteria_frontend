import { useEffect, useState } from "react";
import { api, NOME_CLASSE } from "../lib/api";

interface Linha { pos: number; nome: string; classe: string; resets: number; nivel?: number; guilda?: string | null; abates_total?: number }
interface Rank { resets: Linha[]; killers: { pos: number; nome: string; abates_pvp: number; classe: string }[]; online: number }
interface Guilda { pos: number; nome: string; mestre: string; membros: number; resets: number }

export default function Ranking() {
  const [aba, setAba] = useState<"resets" | "killers" | "guildas">("resets");
  const [classe, setClasse] = useState("");
  const [rk, setRk] = useState<Rank | null>(null); const [gs, setGs] = useState<Guilda[]>([]);
  useEffect(() => { api<Rank>(`/ranking?limite=50${classe ? `&classe=${classe}` : ""}`).then(setRk).catch(() => {}); }, [classe]);
  useEffect(() => { api<{ guildas: Guilda[] }>("/guildas").then((r) => setGs(r.guildas)).catch(() => {}); }, []);
  const b = (id: typeof aba, t: string) => <button onClick={() => setAba(id)} className={`px-3.5 py-2 rounded-full text-sm font-bold ${aba === id ? "bg-teal text-[#04201b]" : "bg-painel2"}`}>{t}</button>;
  return (
    <section className="card">
      <div className="flex flex-wrap items-center gap-2">
        <h1 className="text-2xl font-bold mr-auto">Ranking</h1>
        {b("resets", "Resets")}{b("killers", "PvP")}{b("guildas", "Guildas")}
      </div>
      {aba !== "guildas" && (
        <div className="mt-3 flex gap-1.5 flex-wrap text-xs">
          <button onClick={() => setClasse("")} className={`px-2.5 py-1 rounded-full ${!classe ? "bg-ambar text-black" : "bg-painel2"}`}>Todas</button>
          {Object.entries(NOME_CLASSE).map(([k, n]) => <button key={k} onClick={() => setClasse(k)} className={`px-2.5 py-1 rounded-full ${classe === k ? "bg-ambar text-black" : "bg-painel2"}`}>{n}</button>)}
        </div>
      )}
      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm mono">
          {aba === "resets" && <>
            <thead className="text-suave text-left"><tr><th className="py-1">#</th><th>Nome</th><th>Classe</th><th>Guilda</th><th>Resets</th><th>Nível</th></tr></thead>
            <tbody>{rk?.resets.map((r) => <tr key={r.pos} className="border-t border-borda"><td className="py-2 text-ambar">{r.pos}</td><td>{r.nome}</td><td>{NOME_CLASSE[r.classe] ?? r.classe}</td><td>{r.guilda ?? "—"}</td><td className="text-teal">{r.resets}</td><td>{r.nivel ?? 1}</td></tr>)}</tbody>
          </>}
          {aba === "killers" && <>
            <thead className="text-suave text-left"><tr><th className="py-1">#</th><th>Nome</th><th>Classe</th><th>Abates PvP</th></tr></thead>
            <tbody>{rk?.killers.map((r) => <tr key={r.pos} className="border-t border-borda"><td className="py-2 text-ambar">{r.pos}</td><td>{r.nome}</td><td>{NOME_CLASSE[r.classe] ?? ""}</td><td className="text-magenta">{r.abates_pvp}</td></tr>)}</tbody>
          </>}
          {aba === "guildas" && <>
            <thead className="text-suave text-left"><tr><th className="py-1">#</th><th>Guilda</th><th>Mestre</th><th>Membros</th><th>Resets somados</th></tr></thead>
            <tbody>{gs.map((g) => <tr key={g.nome} className="border-t border-borda"><td className="py-2 text-ambar">{g.pos}</td><td>{g.nome}</td><td>{g.mestre}</td><td>{g.membros}</td><td className="text-teal">{g.resets}</td></tr>)}</tbody>
          </>}
        </table>
        {aba === "killers" && rk?.killers.length === 0 && <p className="text-suave text-sm mt-3">Ninguém venceu no PvP ainda.</p>}
        {aba === "guildas" && gs.length === 0 && <p className="text-suave text-sm mt-3">Nenhuma guilda criada ainda.</p>}
      </div>
    </section>
  );
}
