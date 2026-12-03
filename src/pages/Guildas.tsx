import { useCallback, useEffect, useState } from "react";
import { api, getToken, NOME_CLASSE } from "../lib/api";

interface Guilda { pos: number; nome: string; mestre: string; membros: number; resets: number }
interface Detalhe { nome: string; mestre: string; membros: { nome: string; resets: number; nivel?: number; classe: string }[] }

export default function Guildas() {
  const logado = !!getToken();
  const [gs, setGs] = useState<Guilda[]>([]); const [info, setInfo] = useState({ custo: 0, max: 0, resets_minimo: 0 });
  const [minha, setMinha] = useState<string | null>(null); const [det, setDet] = useState<Detalhe | null>(null);
  const [nome, setNome] = useState(""); const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    api<{ guildas: Guilda[]; custo: number; max: number; resets_minimo: number }>("/guildas").then((r) => { setGs(r.guildas); setInfo(r); }).catch(() => {});
    if (logado) api<{ guilda: string | null }>("/personagem").then((p) => setMinha(p.guilda)).catch(() => {});
  }, [logado]);
  useEffect(carregar, [carregar]);
  useEffect(() => { if (minha) api<Detalhe>(`/guildas/${minha}`).then(setDet).catch(() => {}); else setDet(null); }, [minha]);

  const agir = async (caminho: string, corpo: unknown = {}) => {
    setErro(""); setMsg("");
    try { const r = await api<{ msg: string }>(caminho, { corpo }); setMsg(r.msg); carregar(); }
    catch (e) { setErro((e as Error).message); }
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="card">
        <h1 className="text-2xl font-bold">Guildas</h1>
        <p className="text-sm text-suave mt-1">Membros da mesma guilda não se atacam no PvP. Criar custa {info.custo} nutrientes e pede {info.resets_minimo} reset. Máximo {info.max} membros. Se o mestre sair, a guilda é desfeita.</p>
        {logado && !minha && (
          <div className="mt-3 flex gap-2">
            <input className="campo" placeholder="Nome da guilda (3 a 12)" value={nome} onChange={(e) => setNome(e.target.value)} maxLength={12} />
            <button className="btn" onClick={() => agir("/guildas", { nome })}>Criar</button>
          </div>
        )}
        {det && (
          <div className="mt-4 bg-painel2 rounded-xl p-3">
            <div className="flex justify-between items-center"><b className="text-lg">[{det.nome}]</b><button className="btn btn-ghost !min-h-0 !py-1.5 text-xs" onClick={() => confirm("Sair da guilda?") && agir("/guildas/sair")}>Sair</button></div>
            <div className="text-xs text-suave">Mestre: {det.mestre}</div>
            <ul className="mt-2 text-sm mono flex flex-col gap-1">
              {det.membros.map((m) => (
                <li key={m.nome} className="flex justify-between gap-2"><span>{m.nome} <span className="text-suave text-xs">{NOME_CLASSE[m.classe]}</span></span>
                  <span className="flex gap-2 items-center">{m.resets} R{m.nome !== det.mestre && <button className="text-magenta text-xs" onClick={() => confirm(`Expulsar ${m.nome}?`) && agir("/guildas/expulsar", { nome: m.nome })}>expulsar</button>}</span></li>
              ))}
            </ul>
          </div>
        )}
        {msg && <p className="text-teal text-sm mt-3">{msg}</p>}
        {erro && <p role="alert" className="text-magenta text-sm mt-3">{erro}</p>}
      </section>
      <section className="card">
        <div className="rotulo">Todas as guildas</div>
        <div className="mt-3 flex flex-col gap-2">
          {gs.map((g) => (
            <div key={g.nome} className="bg-painel2 rounded-xl px-3 py-2 flex items-center gap-2 text-sm">
              <b className="text-ambar mono w-6">{g.pos}</b>
              <div className="flex-1"><b>{g.nome}</b><div className="text-xs text-suave">Mestre {g.mestre} · {g.membros} membros · {g.resets} resets</div></div>
              {logado && !minha && g.membros < info.max && <button className="btn !min-h-0 !py-1.5 text-xs" onClick={() => agir(`/guildas/${g.nome}/entrar`)}>Entrar</button>}
            </div>
          ))}
          {gs.length === 0 && <p className="text-suave text-sm">Nenhuma guilda ainda.</p>}
        </div>
      </section>
    </div>
  );
}
