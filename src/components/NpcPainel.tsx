import { useCallback, useEffect, useState } from "react";
import { api, type Bolsa, type Item } from "../lib/api";
import { ICONE_CONS, ItemDetalhe, ItemTile, iconeItem } from "./Itens";
import Missoes from "./Missoes";

interface Loja { codigo: string; nome: string; preco: number; tipo: "cons" | "item"; descricao?: string; item?: Item }
interface Receita { codigo: string; nome: string; pede: string; nutrientes: number }
interface InfoMelhorar { de: number; para: number; custo: number; chance: number; perde: boolean }
type ItemMelhorar = Item & { onde: string; melhorar: InfoMelhorar };
interface Resp extends Bolsa {
  npc: { codigo: string; nome: string; icone: string; fala: string }; loja: Loja[]; receitas?: Receita[]; chance?: number;
  melhorar?: ItemMelhorar[]; enz_lig?: number;
}

/** Janela que abre ao falar com um NPC (Mercador, Ferreira, Máquina do Caos, Cientista). */
export default function NpcPainel({ npc, onFechar, onMudou }: { npc: string; onFechar: () => void; onMudou?: () => void }) {
  const [d, setD] = useState<Resp | null>(null);
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");
  const [receita, setReceita] = useState<string>("flagelo1");
  const [escolhidos, setEscolhidos] = useState<string[]>([]);
  const [verItem, setVerItem] = useState<Item | null>(null);
  const [tierF, setTierF] = useState(1);
  const [selMel, setSelMel] = useState<string | null>(null);
  const [proteger, setProteger] = useState(false);

  const carregar = useCallback(() => { api<Resp>(`/npc/${npc}`).then(setD).catch((e: Error) => setErro(e.message)); }, [npc]);
  useEffect(carregar, [carregar]);

  const agir = async (caminho: string, corpo: unknown) => {
    setErro(""); setMsg("");
    try {
      const r = await api<Bolsa & { msg?: string; ok?: boolean; chance?: number }>(caminho, { corpo });
      setD((v) => (v ? { ...v, ...r } : v)); onMudou?.();
      setMsg((r.ok === false ? "❌ " : r.ok ? "✅ " : "") + (r.msg ?? "Feito.") + (r.chance ? ` (chance ${r.chance}%)` : ""));
      setEscolhidos([]);
    } catch (e) { setErro((e as Error).message); }
  };

  if (!d) return <div className="p-4 text-suave">{erro || "Falando com o NPC…"}</div>;
  const vende = d.npc.codigo === "mercador" || d.npc.codigo === "ferreiro";
  const mel = d.melhorar?.find((x) => x.uid === selMel) ?? null;
  const melhorarItem = async () => {
    if (!mel) return;
    await agir("/npc/melhorar", { uid: mel.uid, proteger: proteger && mel.melhorar.perde });
    carregar(); // atualiza a lista (novo nível, novo custo, enzimas)
  };

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="font-bold text-lg">{d.npc.icone} {d.npc.nome}</div>
          <div className="text-sm text-[#cfe6e2] italic">“{d.npc.fala}”</div>
        </div>
        <button className="btn btn-ghost !min-h-0 !py-1.5" onClick={onFechar}>Fechar</button>
      </div>
      <div className="text-xs mono text-suave">Você tem {d.nutrientes} nutrientes · bolsa {d.inventario.length}/{d.capacidade}</div>

      {d.npc.codigo === "cientista" && <Missoes />}

      {d.melhorar && (
        <div className="bg-painel2 rounded-xl p-2.5">
          <div className="rotulo mb-1">⚒️ Melhorar item (+1 até +15)</div>
          <p className="text-xs text-suave mb-2">Até +6 sempre dá certo. Do +7 em diante pode falhar e o item cai 1 nível; uma Enzima de Ligação protege. De +10 a +15 cada nível vale em dobro. Funciona na bolsa e no que está equipado.</p>
          <div className="flex flex-wrap gap-1.5">
            {d.melhorar.map((it) => (
              <div key={it.uid} className="flex flex-col items-center">
                <ItemTile it={it} pequeno ativo={selMel === it.uid} onClick={() => setSelMel(it.uid)} />
                <span className="text-[9px] mono text-suave">{it.onde === "equipado" ? "equipado" : ""}</span>
              </div>
            ))}
            {d.melhorar.length === 0 && <span className="text-xs text-suave">Nenhum item para melhorar.</span>}
          </div>
          {mel && (
            <div className="mt-2 flex flex-col gap-1.5 text-sm">
              <div><b>{mel.titulo}</b>: <span className="mono">+{mel.melhorar.de} → +{mel.melhorar.para}</span></div>
              <div className="text-xs mono">
                Custo <span className={d.nutrientes >= mel.melhorar.custo ? "text-ambar" : "text-magenta"}>{mel.melhorar.custo} nutrientes</span> ·
                chance <span className={mel.melhorar.chance >= 70 ? "text-teal" : mel.melhorar.chance >= 45 ? "text-ambar" : "text-magenta"}> {mel.melhorar.chance}%</span>
                {mel.melhorar.perde ? " · se falhar cai 1 nível" : " · não tem como falhar"}
              </div>
              {mel.melhorar.perde && (
                <label className="text-xs flex items-center gap-2">
                  <input type="checkbox" checked={proteger} disabled={!d.enz_lig} onChange={(e) => setProteger(e.target.checked)} />
                  Proteger com 1 Enzima de Ligação (você tem {d.enz_lig ?? 0})
                </label>
              )}
              <button className="btn" disabled={d.nutrientes < mel.melhorar.custo} onClick={melhorarItem}>⚒️ Melhorar para +{mel.melhorar.para}</button>
            </div>
          )}
        </div>
      )}

      {d.loja.length > 0 && (
        <div>
          <div className="rotulo mb-1.5">À venda {d.npc.codigo === "ferreiro" ? "(itens normais, pagos com nutrientes)" : ""}</div>
          {d.npc.codigo === "ferreiro" && (
            <div className="mb-2 flex gap-1.5 flex-wrap">
              {[1, 2, 3, 4, 5].map((t) => <button key={t} onClick={() => setTierF(t)} className={`px-3 py-1 rounded-full text-xs font-bold ${tierF === t ? "bg-ambar text-black" : "bg-painel2"}`}>Tier {t}</button>)}
            </div>
          )}
          <div className="grid sm:grid-cols-2 gap-1.5">
            {d.loja.filter((l) => !l.item || l.item.tier === tierF).map((l) => (
              <div key={l.codigo} className="bg-painel2 rounded-xl px-2.5 py-2 flex items-center gap-2 text-sm">
                <span className="text-xl">{l.tipo === "cons" ? ICONE_CONS[l.codigo] : iconeItem(l.item!)}</span>
                <div className="flex-1 min-w-0">
                  <button type="button" className="font-bold text-left truncate block w-full" onClick={() => l.item && setVerItem(l.item)}>{l.nome}</button>
                  <div className="text-xs text-ambar mono">{l.preco} nutrientes</div>
                </div>
                {l.tipo === "cons" ? (
                  <>
                    <button className="btn !min-h-0 !py-1.5 !px-2.5 text-xs" onClick={() => agir("/npc/comprar", { npc, codigo: l.codigo, qtd: 1 })}>+1</button>
                    <button className="btn btn-ghost !min-h-0 !py-1.5 !px-2.5 text-xs" onClick={() => agir("/npc/comprar", { npc, codigo: l.codigo, qtd: 10 })}>+10</button>
                  </>
                ) : <button className="btn !min-h-0 !py-1.5 !px-2.5 text-xs" onClick={() => agir("/npc/comprar", { npc, codigo: l.codigo, qtd: 1 })}>Comprar</button>}
              </div>
            ))}
          </div>
          {verItem && <div className="mt-2 bg-painel2 rounded-xl p-2.5"><ItemDetalhe it={verItem} /></div>}
        </div>
      )}

      {vende && (
        <div>
          <div className="rotulo mb-1.5">Vender da bolsa (toque no item)</div>
          <div className="flex flex-wrap gap-1.5">
            {d.inventario.map((it) => (
              <div key={it.uid} className="flex flex-col items-center">
                <ItemTile it={it} pequeno onClick={() => confirm(`Vender ${it.titulo} por ${it.venda} nutrientes?`) && agir("/inventario/vender", { uid: it.uid })} />
                <span className="text-[9px] mono text-ambar">{it.venda}</span>
              </div>
            ))}
            {d.inventario.length === 0 && <span className="text-xs text-suave">Nada para vender.</span>}
          </div>
        </div>
      )}

      {d.receitas && (
        <div>
          <div className="rotulo mb-1.5">Combinações</div>
          <div className="flex flex-col gap-1.5">
            {d.receitas.map((r) => (
              <label key={r.codigo} className={`bg-painel2 rounded-xl px-3 py-2 text-sm cursor-pointer ${receita === r.codigo ? "ring-2 ring-ambar" : ""}`}>
                <input type="radio" name="rec" className="mr-2" checked={receita === r.codigo} onChange={() => setReceita(r.codigo)} />
                <b>{r.nome}</b><div className="text-xs text-suave mt-0.5">{r.pede}</div>
              </label>
            ))}
          </div>
          <div className="rotulo mt-3 mb-1.5">Coloque itens na máquina (até 3)</div>
          <div className="flex flex-wrap gap-1.5">
            {d.inventario.map((it) => (
              <ItemTile key={it.uid} it={it} pequeno ativo={escolhidos.includes(it.uid)}
                onClick={() => setEscolhidos((e) => e.includes(it.uid) ? e.filter((x) => x !== it.uid) : e.length < 3 ? [...e, it.uid] : e)} />
            ))}
          </div>
          <div className="mt-1 text-xs text-suave">Enzimas na bolsa: {d.consumiveis.filter((c) => c.tipo === "enzima").map((c) => `${c.nome} x${c.qtd}`).join(" · ") || "nenhuma"}</div>
          <button className="btn w-full mt-2" disabled={escolhidos.length === 0} onClick={() => confirm("Combinar? Se falhar, materiais podem se perder.") && agir("/npc/caos", { receita, uids: escolhidos })}>🌀 Combinar</button>
        </div>
      )}
      {msg && <p className="text-teal text-sm">{msg}</p>}
      {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
    </div>
  );
}
