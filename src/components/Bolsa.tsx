import { useCallback, useEffect, useRef, useState } from "react";
import { api, NOME_SLOT, type Bolsa as TBolsa, type Item } from "../lib/api";
import { ICONE_CONS, ItemDetalhe, ItemTile } from "./Itens";

const SLOTS = ["arma", "armadura", "escudo", "asas", "pendente", "anel1", "anel2", "mascote"];

/** Inventário estilo MU: equipamentos, bolsa, poções e enzimas. Funciona no jogo e na página da conta. */
export default function Bolsa({ onFechar, onMudou, onMostrar }: { onFechar?: () => void; onMudou?: () => void; onMostrar?: (it: Item) => void }) {
  const [b, setB] = useState<TBolsa | null>(null);
  const [sel, setSel] = useState<{ it: Item; slot?: string } | null>(null);
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  const detalheRef = useRef<HTMLDivElement>(null);
  useEffect(() => { if (sel) detalheRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" }); }, [sel]);

  const carregar = useCallback(() => { api<TBolsa>("/inventario").then(setB).catch((e: Error) => setErro(e.message)); }, []);
  useEffect(carregar, [carregar]);

  const agir = async (caminho: string, corpo: unknown, depois?: (r: TBolsa) => void) => {
    setErro(""); setMsg("");
    try {
      const r = await api<TBolsa>(caminho, { corpo });
      setB(r); setSel(null); onMudou?.();
      if (r.msg) setMsg(r.msg);
      depois?.(r);
    } catch (e) { setErro((e as Error).message); }
  };

  if (!b) return <div className="p-4 text-suave">{erro || "Abrindo a bolsa…"}</div>;
  const enzimas = b.consumiveis.filter((c) => ["enz_lig", "enz_mut", "enz_vit"].includes(c.codigo));
  const podeVender = b.perto.length > 0;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div className="font-bold text-lg">🎒 Bolsa <span className="text-xs text-suave mono">{b.inventario.length}/{b.capacidade} · {b.nutrientes} nutrientes · poder {b.poder}</span></div>
        {onFechar && <button className="btn btn-ghost !min-h-0 !py-1.5" onClick={onFechar}>Fechar</button>}
      </div>
      <div className="grid md:grid-cols-[auto_1fr] gap-3">
        <div>
          <div className="rotulo mb-1.5">Equipado</div>
          <div className="grid grid-cols-4 gap-1.5 w-max">
            {SLOTS.map((s) => {
              const it = b.equipado[s];
              return (
                <div key={s} className="flex flex-col items-center gap-0.5">
                  {it ? <ItemTile it={it} pequeno ativo={sel?.it.uid === it.uid} onClick={() => setSel({ it, slot: s })} />
                    : <div className="w-11 h-11 rounded-lg border-2 border-dashed border-borda grid place-items-center text-suave/50 text-xs">—</div>}
                  <span className="text-[9px] text-suave w-14 text-center leading-tight">{NOME_SLOT[s]}</span>
                </div>
              );
            })}
          </div>
          <div className="mt-2 text-[11px] mono text-suave grid grid-cols-2 gap-x-3">
            <span>Dano {b.stats.dano}</span><span>Defesa {b.stats.defesa}</span><span>Vida {b.stats.hp_max}</span>
            <span>Crítico {b.stats.crit}%</span><span>Excelente {b.stats.exc}%</span><span>Redução {b.stats.dd}%</span>
            <span>Reflexo {b.stats.reflexo}%</span><span>Absorção {b.stats.absorcao}%</span>
          </div>
        </div>
        <div>
          <div className="rotulo mb-1.5">Itens <span className="normal-case text-[10px] text-suave">— ▲ melhor · ▼ pior · = igual · 🚫 não pode usar (toque para ver as diferenças)</span></div>
          <div className="flex flex-wrap gap-1.5">
            {[...b.inventario].sort((x, y) => (x.comp?.veredito === "melhor" ? 0 : 1) - (y.comp?.veredito === "melhor" ? 0 : 1)).map((it) => <ItemTile key={it.uid} it={it} pequeno ativo={sel?.it.uid === it.uid} onClick={() => setSel({ it })} />)}
            {b.inventario.length === 0 && <span className="text-xs text-suave">Vazia. Os itens caem dos bichos — passe por cima para pegar.</span>}
          </div>
          <div className="rotulo mt-3 mb-1.5">Poções e enzimas</div>
          <div className="flex flex-wrap gap-1.5">
            {b.consumiveis.map((c) => (
              <div key={c.codigo} title={c.descricao} className="bg-painel2 rounded-lg px-2 py-1 text-xs flex items-center gap-1">
                <span>{ICONE_CONS[c.codigo]}</span><span>{c.nome}</span><b className="mono text-ambar">x{c.qtd}</b>
              </div>
            ))}
          </div>
        </div>
      </div>

      {sel && (
        <div ref={detalheRef} className="bg-painel2 rounded-xl p-3 flex flex-col gap-2">
          <ItemDetalhe it={sel.it} />
          <div className="flex flex-wrap gap-2">
            {sel.slot ? <button className="btn btn-ghost !min-h-0 !py-2" onClick={() => agir("/inventario/desequipar", { slot: sel.slot })}>Desequipar</button>
              : <button className="btn !min-h-0 !py-2" onClick={() => agir("/inventario/equipar", { uid: sel.it.uid })}>Equipar</button>}
            {!sel.slot && podeVender && <button className="btn btn-ghost !min-h-0 !py-2" onClick={() => agir("/inventario/vender", { uid: sel.it.uid })}>Vender ({sel.it.venda})</button>}
            {onMostrar && <button className="btn btn-ghost !min-h-0 !py-2" onClick={() => onMostrar(sel.it)}>💬 Mostrar no chat</button>}
            {!sel.slot && <button className="btn btn-ghost !min-h-0 !py-2 !text-magenta" onClick={() => confirm(`Jogar fora ${sel.it.titulo}?`) && agir("/inventario/descartar", { uid: sel.it.uid })}>Descartar</button>}
            {enzimas.map((e) => (
              <button key={e.codigo} className="btn btn-ghost !min-h-0 !py-2" title={e.descricao}
                onClick={() => agir("/inventario/enzima", { enzima: e.codigo, uid: sel.it.uid })}>
                {ICONE_CONS[e.codigo]} {e.nome} (x{e.qtd})
              </button>
            ))}
          </div>
          {!podeVender && !sel.slot && <p className="text-[11px] text-suave">Para vender, fique perto de um NPC na zona segura.</p>}
        </div>
      )}
      {msg && <p className="text-teal text-sm">{msg}</p>}
      {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
    </div>
  );
}
