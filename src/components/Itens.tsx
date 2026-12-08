import type { Item } from "../lib/api";

export function iconeItem(it: Pick<Item, "tipo" | "estilo">) {
  if (it.tipo === "arma") return it.estilo === "magia" ? "🔮" : it.estilo === "distancia" ? "🏹" : "🗡️";
  return { armadura: "🧱", escudo: "🫧", asas: "〰️", pendente: "🧬", anel: "💍", mascote: "🐾" }[it.tipo] ?? "❔";
}
export const ICONE_CONS: Record<string, string> = {
  pocao_p: "🧪", pocao_m: "🧪", pocao_g: "🧪", arr_veneno: "☠️", arr_gelo: "❄️", arr_protecao: "🛡️", enz_lig: "💎", enz_mut: "🔷", enz_vit: "💚", enz_caos: "🌀",
};

export function corItem(it: Item) {
  if ((it as Item & { full?: boolean }).full) return "#ff9cf0";
  if (it.tipo === "asas") return "#ffd84a";
  if (it.exc?.length) return "#3dffb0";
  if (it.nv >= 7) return "#7fd4ff";
  return "#e6f6f3";
}

export function ItemTile({ it, ativo, onClick, pequeno }: { it: Item; ativo?: boolean; onClick?: () => void; pequeno?: boolean }) {
  const cor = corItem(it);
  return (
    <button type="button" onClick={onClick} title={it.titulo}
      className={`relative rounded-lg bg-painel2 grid place-items-center ${pequeno ? "w-11 h-11 text-lg" : "w-14 h-14 text-2xl"} ${ativo ? "ring-2 ring-ambar" : ""}`}
      style={{ border: `2px solid ${cor}55`, boxShadow: it.exc?.length ? `0 0 8px ${cor}66 inset` : undefined }}>
      <span>{iconeItem(it)}</span>
      {it.nv > 0 && <span className="absolute top-0 right-0.5 text-[10px] font-bold mono" style={{ color: cor }}>+{it.nv}</span>}
      {it.tipo !== "mascote" && <span className="absolute bottom-0 left-1 text-[9px] text-suave mono">T{it.tier}</span>}
      {it.comp && <SetaComp v={it.comp.veredito} />}
    </button>
  );
}

const SETA: Record<string, [string, string, string]> = {
  melhor: ["▲", "#3dffb0", "Melhor que o seu"], pior: ["▼", "#ff4f5e", "Pior que o seu"],
  igual: ["=", "#9fb8b4", "Igual ao seu"], nao_pode: ["🚫", "#ffb347", "Você ainda não pode usar"],
};

/** Setinha no canto do item: ▲ melhor, ▼ pior, = igual, 🚫 não pode usar. */
export function SetaComp({ v }: { v: string }) {
  const [ic, cor] = SETA[v] ?? SETA.igual;
  return <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full grid place-items-center text-[11px] font-black shadow"
    style={{ background: v === "nao_pode" ? "#3a2a10" : "#06141a", color: cor, border: `1.5px solid ${cor}` }}>{ic}</span>;
}

export function Comparativo({ it }: { it: Item }) {
  const c = it.comp;
  if (!c) return null;
  const [ic, cor, txt] = SETA[c.veredito] ?? SETA.igual;
  const ds = Object.entries(c.deltas);
  return (
    <div className="mt-2 rounded-lg px-2.5 py-2" style={{ background: `${cor}14`, border: `1px solid ${cor}55` }}>
      <div className="font-bold text-sm" style={{ color: cor }}>{ic} {c.vazio && c.veredito === "melhor" ? "Espaço vazio: equipar já ajuda" : txt}</div>
      {c.motivo && <div className="text-xs text-[#ffd8a8]">{c.motivo}</div>}
      {ds.length > 0 && (
        <div className="mt-1 grid grid-cols-2 gap-x-3 text-xs mono">
          {ds.map(([k, d]) => <span key={k} style={{ color: d > 0 ? "#3dffb0" : "#ff4f5e" }}>{d > 0 ? "▲ +" : "▼ "}{Number.isInteger(d) ? d : d.toFixed(1)} {k}</span>)}
        </div>
      )}
      {ds.length === 0 && !c.motivo && <div className="text-xs text-suave">Nenhuma diferença nas suas estatísticas.</div>}
    </div>
  );
}

export function ItemDetalhe({ it }: { it: Item }) {
  return (
    <div>
      <div className="font-bold" style={{ color: corItem(it) }}>{it.titulo}</div>
      <div className="text-xs text-suave">Tier {it.tier} · requer poder {it.req} · vende por {it.venda} nutrientes</div>
      <ul className="mt-1 text-xs mono">{it.linhas.map((l) => <li key={l}>{l}</li>)}</ul>
      {it.extras.length > 0 && <ul className="mt-1 text-xs" style={{ color: "#3dffb0" }}>{it.extras.map((l) => <li key={l}>{l}</li>)}</ul>}
      <Comparativo it={it} />
    </div>
  );
}
