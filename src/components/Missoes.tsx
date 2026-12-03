import { useEffect, useState } from "react";
import { api, type Missao } from "../lib/api";

export default function Missoes() {
  const [ms, setMs] = useState<Missao[]>([]); const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  useEffect(() => { api<{ missoes: Missao[] }>("/missoes").then((r) => setMs(r.missoes)).catch((e: Error) => setErro(e.message)); }, []);
  const resgatar = async (id: string) => {
    setErro(""); setMsg("");
    try { const r = await api<{ missoes: Missao[]; msg: string }>(`/missoes/${id}/resgatar`, { corpo: {} }); setMs(r.missoes); setMsg(r.msg); }
    catch (e) { setErro((e as Error).message); }
  };
  return (
    <div className="flex flex-col gap-2">
      {ms.map((m) => (
        <div key={m.id} className="bg-painel2 rounded-xl px-3 py-2.5">
          <div className="flex justify-between gap-2 text-sm"><b>{m.titulo}</b><span className="mono text-suave">{m.progresso}/{m.alvo}</span></div>
          <div className="mt-1.5 h-2 rounded bg-painel"><div className="h-full rounded bg-ambar" style={{ width: `${(m.progresso / m.alvo) * 100}%` }} /></div>
          <div className="mt-1.5 flex items-center justify-between gap-2 text-xs">
            <span className="text-suave">🎁 {m.recompensa_texto}</span>
            {m.resgatada ? <span className="text-teal font-bold">Resgatada ✓</span>
              : <button className="btn !min-h-0 !py-1.5 !px-3 text-xs" disabled={!m.pronta} onClick={() => resgatar(m.id)}>Resgatar</button>}
          </div>
        </div>
      ))}
      <p className="text-[11px] text-suave">As missões renovam todo dia à meia-noite (Brasília).</p>
      {msg && <p className="text-teal text-sm">{msg}</p>}
      {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
    </div>
  );
}
