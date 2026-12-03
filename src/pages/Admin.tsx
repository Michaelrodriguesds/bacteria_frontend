import { useState } from "react";
import { API_BASE } from "../lib/api";

interface Pedido { id: string; usuario: string; creditos: number; preco: string; status: string; em: string }
interface Resumo { online: number; contas: number; personagens: number; movimentos: { usuario: string; qtd: number; motivo: string; em: string }[] }

async function admin<T>(chave: string, caminho: string, corpo?: unknown): Promise<T> {
  const r = await fetch(`${API_BASE}/api${caminho}`, {
    method: corpo ? "POST" : "GET", headers: { "Content-Type": "application/json", "x-admin-key": chave },
    body: corpo ? JSON.stringify(corpo) : undefined,
  });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(typeof d.detail === "string" ? d.detail : "Erro");
  return d as T;
}

/** Painel do dono: dar créditos (após receber o Pix), banir e ver o histórico. */
export default function Admin() {
  const [chave, setChave] = useState(() => sessionStorage.getItem("adm") ?? "");
  const [res, setRes] = useState<Resumo | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [f, setF] = useState({ usuario: "", quantidade: 100, motivo: "pix" });
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  const rodar = async (fn: () => Promise<unknown>) => {
    setErro(""); setMsg("");
    try { const r = (await fn()) as { msg?: string }; if (r?.msg) setMsg(r.msg); setRes(await admin<Resumo>(chave, "/admin/resumo")); setPedidos((await admin<{ pedidos: Pedido[] }>(chave, "/admin/pedidos")).pedidos); sessionStorage.setItem("adm", chave); }
    catch (e) { setErro((e as Error).message); }
  };
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="card flex flex-col gap-3">
        <h1 className="text-2xl font-bold">Administração</h1>
        <label className="text-sm text-suave">Chave de administrador (ADMIN_KEY do Render)<input className="campo mt-1" type="password" value={chave} onChange={(e) => setChave(e.target.value)} /></label>
        <button className="btn btn-ghost" onClick={() => rodar(async () => ({}))}>Entrar / atualizar</button>
        <div className="rotulo mt-2">Dar créditos</div>
        <input className="campo" placeholder="Usuário" value={f.usuario} onChange={(e) => setF({ ...f, usuario: e.target.value })} />
        <div className="flex gap-2">
          <input className="campo" type="number" value={f.quantidade} onChange={(e) => setF({ ...f, quantidade: Number(e.target.value) })} />
          <input className="campo" placeholder="Motivo (ex.: pix 30/11)" value={f.motivo} onChange={(e) => setF({ ...f, motivo: e.target.value })} />
        </div>
        <div className="flex gap-2">
          <button className="btn flex-1" onClick={() => rodar(() => admin(chave, "/admin/creditos", f))}>Dar créditos</button>
          <button className="btn btn-ghost" onClick={() => confirm(`Banir ${f.usuario}?`) && rodar(() => admin(chave, "/admin/banir", { usuario: f.usuario, banir: true }))}>Banir</button>
          <button className="btn btn-ghost" onClick={() => rodar(() => admin(chave, "/admin/banir", { usuario: f.usuario, banir: false }))}>Desbanir</button>
        </div>
        {msg && <p className="text-teal text-sm">{msg}</p>}
        {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
      </section>
      {res && (
        <section className="card md:col-span-2">
          <div className="rotulo">Pedidos de créditos esperando ({pedidos.length})</div>
          <p className="text-xs text-suave mt-1">Confira se o pagamento chegou e aprove. Cada pedido só pode ser aprovado uma vez.</p>
          <div className="mt-2 flex flex-col gap-1.5">
            {pedidos.map((p) => (
              <div key={p.id} className="bg-painel2 rounded-xl px-3 py-2 flex flex-wrap items-center gap-2 text-sm">
                <span className="mono flex-1">#{p.id} · <b>{p.usuario}</b> · {p.creditos} créditos · {p.preco} · {new Date(p.em).toLocaleString("pt-BR")}</span>
                <button className="btn !min-h-0 !py-1.5 text-xs" onClick={() => confirm(`Aprovar ${p.creditos} créditos para ${p.usuario}?`) && rodar(() => admin(chave, `/admin/pedidos/${p.id}/aprovar`, {}))}>Aprovar</button>
                <button className="btn btn-ghost !min-h-0 !py-1.5 text-xs" onClick={() => confirm("Recusar este pedido?") && rodar(() => admin(chave, `/admin/pedidos/${p.id}/recusar`, {}))}>Recusar</button>
              </div>
            ))}
            {pedidos.length === 0 && <p className="text-sm text-suave">Nenhum pedido esperando.</p>}
          </div>
        </section>
      )}
      {res && (
        <section className="card">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div><div className="mono text-2xl text-teal">{res.online}</div><div className="text-xs text-suave">online</div></div>
            <div><div className="mono text-2xl">{res.contas}</div><div className="text-xs text-suave">contas</div></div>
            <div><div className="mono text-2xl">{res.personagens}</div><div className="text-xs text-suave">personagens</div></div>
          </div>
          <div className="rotulo mt-4">Últimos movimentos de créditos</div>
          <ul className="mt-2 text-xs mono flex flex-col gap-1">
            {res.movimentos.map((m, i) => <li key={i} className="flex justify-between gap-2"><span>{m.usuario} · {m.motivo}</span><span className={m.qtd >= 0 ? "text-teal" : "text-magenta"}>{m.qtd > 0 ? "+" : ""}{m.qtd}</span></li>)}
          </ul>
        </section>
      )}
    </div>
  );
}
