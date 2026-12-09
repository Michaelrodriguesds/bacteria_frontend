import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, getToken, type Item } from "../lib/api";
import { ItemDetalhe, ItemTile } from "../components/Itens";

interface ItemLoja { codigo: string; nome: string; preco: number; descricao: string }
interface Equip { codigo: string; categoria: "full" | "raro"; tier: number; nome: string; preco: number; item: Item }
interface Pacote { codigo: string; creditos: number; preco: string }
interface Pedido { id: string; creditos: number; preco: string; status: string; em: string }
interface Loja {
  itens: ItemLoja[]; pacotes: Pacote[]; equipamentos: Equip[]; contato: { whatsapp: string; email: string };
  creditos: number; vip_ate: number; acelera_ate: number; visual: string | null; maior_idade: boolean; aviso: string;
}

const data = (ts: number) => new Date(ts * 1000).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" });
const COR_STATUS: Record<string, string> = { pendente: "text-ambar", aprovado: "text-teal", recusado: "text-magenta" };

export default function LojaPage() {
  const logado = !!getToken();
  const [l, setL] = useState<Loja | null>(null);
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [aba, setAba] = useState<"full" | "raro" | "vip" | "creditos">("full");
  const [tier, setTier] = useState(1);
  const [sel, setSel] = useState<Equip | null>(null);
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    if (!logado) return;
    api<Loja>("/loja").then(setL).catch((e: Error) => setErro(e.message));
    api<{ pedidos: Pedido[] }>("/loja/pedidos").then((r) => setPedidos(r.pedidos)).catch(() => {});
  }, [logado]);
  useEffect(carregar, [carregar]);

  const rodar = async (fn: () => Promise<{ msg: string }>) => {
    setErro(""); setMsg("");
    try { const r = await fn(); setMsg(r.msg); setSel(null); carregar(); } catch (e) { setErro((e as Error).message); }
  };

  if (!logado) return <section className="card"><h1 className="text-2xl font-bold">Loja e VIP</h1><p className="mt-2 text-suave">Entre na sua conta para ver a loja.</p><Link to="/" className="btn mt-3">Entrar</Link></section>;
  if (!l) return <p className="text-suave">{erro || "Carregando…"}</p>;
  const agora = Date.now() / 1000;
  const b = (id: typeof aba, t: string) => <button onClick={() => { setAba(id); setSel(null); }} className={`px-3.5 py-2 rounded-full text-sm font-bold whitespace-nowrap ${aba === id ? "bg-teal text-[#04201b]" : "bg-painel2"}`}>{t}</button>;
  const lista = l.equipamentos.filter((e) => e.categoria === aba && (aba === "raro" || e.tier === tier));
  const zap = l.contato.whatsapp;

  return (
    <div className="grid gap-5 md:grid-cols-3 [&>*]:min-w-0">
      <section className="card md:col-span-1">
        <div className="rotulo">Seus créditos</div>
        <div className="mono text-5xl font-bold text-ambar mt-1">{l.creditos}</div>
        <p className="text-xs text-suave mt-1">Créditos são a moeda da loja (dinheiro de verdade). Nutrientes são a moeda do jogo: compram itens normais com os NPCs.</p>
        <div className="mt-3 text-sm flex flex-col gap-1">
          <div>VIP: {l.vip_ate > agora ? <b className="text-teal">ativo até {data(l.vip_ate)}</b> : <span className="text-suave">inativo</span>}</div>
          <div>Acelerador: {l.acelera_ate > agora ? <b className="text-teal">até {data(l.acelera_ate)}</b> : <span className="text-suave">inativo</span>}</div>
          <div>Visual: <b>{l.visual ?? "padrão"}</b></div>
        </div>
        <button className="btn w-full mt-4" onClick={() => setAba("creditos")}>Comprar créditos</button>
        <p className="mt-3 text-xs text-suave">{l.aviso}</p>
      </section>

      <section className="card md:col-span-2">
        <div className="flex gap-2 overflow-x-auto pb-1">{b("full", "Itens Full")}{b("raro", "Raros")}{b("vip", "VIP e extras")}{b("creditos", "Créditos")}</div>
        {!l.maior_idade && <p className="mt-3 text-sm text-magenta">Compras são só para maiores de 18 anos.</p>}

        {(aba === "full" || aba === "raro") && (
          <>
            <p className="mt-3 text-sm text-[#cfe6e2]">
              {aba === "full"
                ? "Itens Full: todas as 4 opções Mutantes + Sorte + opção +16. Os bichos e o chefe nunca dropam itens assim (no máximo 2 opções)."
                : "Flagelos (as asas do MU) prontos, sem precisar da Máquina do Caos."}
              {" "}Ainda é preciso ter o poder pedido para equipar.
            </p>
            {aba === "full" && (
              <div className="mt-3 flex gap-1.5 flex-wrap">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((t) => <button key={t} onClick={() => { setTier(t); setSel(null); }} className={`px-3 py-1 rounded-full text-xs font-bold ${tier === t ? "bg-ambar text-black" : "bg-painel2"}`}>Tier {t}</button>)}
              </div>
            )}
            <div className="mt-3 grid sm:grid-cols-2 gap-2">
              {lista.map((e) => (
                <button key={e.codigo} type="button" onClick={() => setSel(e)} className={`bg-painel2 rounded-xl p-2.5 flex items-center gap-2.5 text-left ${sel?.codigo === e.codigo ? "ring-2 ring-ambar" : ""}`}>
                  <ItemTile it={e.item} pequeno />
                  <div className="flex-1 min-w-0"><div className="font-bold text-sm truncate">{e.nome}</div><div className="text-xs text-suave">poder {e.item.req}</div></div>
                  <span className="mono text-ambar font-bold text-sm">{e.preco}</span>
                </button>
              ))}
            </div>
            {sel && (
              <div className="mt-3 bg-painel2 rounded-xl p-3 flex flex-col gap-2">
                <ItemDetalhe it={sel.item} />
                <button className="btn" disabled={!l.maior_idade || l.creditos < sel.preco}
                  onClick={() => confirm(`Comprar ${sel.nome} por ${sel.preco} créditos?`) && rodar(() => api("/loja/comprar-item", { corpo: { codigo: sel.codigo } }))}>
                  Comprar por {sel.preco} créditos
                </button>
                {l.creditos < sel.preco && <p className="text-xs text-suave">Faltam {sel.preco - l.creditos} créditos.</p>}
              </div>
            )}
          </>
        )}

        {aba === "vip" && (
          <div className="mt-3 grid sm:grid-cols-2 gap-3">
            {l.itens.map((i) => (
              <div key={i.codigo} className="bg-painel2 rounded-xl p-3 flex flex-col gap-1.5">
                <b>{i.nome}</b><p className="text-sm text-suave flex-1">{i.descricao}</p>
                <div className="flex items-center justify-between"><span className="mono text-ambar font-bold">{i.preco} créditos</span>
                  <button className="btn !min-h-0 !py-2" disabled={!l.maior_idade || l.creditos < i.preco}
                    onClick={() => confirm(`Comprar ${i.nome}?`) && rodar(() => api("/loja/comprar", { corpo: { codigo: i.codigo } }))}>Comprar</button></div>
              </div>
            ))}
            {l.visual && <button className="btn btn-ghost" onClick={() => rodar(() => api("/loja/visual-padrao", { corpo: {} }))}>Voltar ao visual padrão</button>}
          </div>
        )}

        {aba === "creditos" && (
          <div className="mt-3 flex flex-col gap-3">
            <p className="text-sm text-[#cfe6e2]">1) Escolha um pacote e faça o pedido. 2) Fale com o dono do jogo pelo contato abaixo e pague. 3) Os créditos entram na sua conta assim que ele liberar.</p>
            <div className="grid sm:grid-cols-2 gap-2">
              {l.pacotes.map((p) => (
                <div key={p.codigo} className="bg-painel2 rounded-xl px-3 py-2.5 flex items-center justify-between gap-2">
                  <div><b className="text-ambar mono">{p.creditos}</b> créditos<div className="text-xs text-suave">{p.preco}</div></div>
                  <button className="btn !min-h-0 !py-2" disabled={!l.maior_idade} onClick={() => rodar(() => api("/loja/pedido", { corpo: { pacote: p.codigo } }))}>Pedir</button>
                </div>
              ))}
            </div>
            <div className="bg-painel2 rounded-xl p-3 text-sm">
              <b>Contato para pagamento</b>
              {zap ? <div className="mt-1"><a className="text-teal underline" target="_blank" rel="noreferrer" href={`https://wa.me/${zap}?text=${encodeURIComponent(`Olá! Quero pagar meu pedido de créditos do Bacteria${pedidos[0] ? ` (pedido ${pedidos[0].id})` : ""}.`)}`}>Chamar no WhatsApp</a></div> : null}
              {l.contato.email ? <div className="mt-1">E-mail: <span className="mono">{l.contato.email}</span></div> : null}
              {!zap && !l.contato.email && <div className="mt-1 text-suave">O dono ainda não cadastrou o contato.</div>}
            </div>
            {pedidos.length > 0 && (
              <div>
                <div className="rotulo mb-1.5">Seus pedidos</div>
                <div className="flex flex-col gap-1 text-sm mono">
                  {pedidos.map((p) => <div key={p.id} className="flex justify-between gap-2 bg-painel2 rounded-lg px-3 py-1.5"><span>#{p.id} · {p.creditos} cr · {p.preco}</span><b className={COR_STATUS[p.status]}>{p.status}</b></div>)}
                </div>
              </div>
            )}
          </div>
        )}
        {msg && <p className="text-teal text-sm mt-3">{msg}</p>}
        {erro && <p role="alert" className="text-magenta text-sm mt-3">{erro}</p>}
      </section>
    </div>
  );
}
