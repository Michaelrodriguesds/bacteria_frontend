import type { Item } from "../lib/api";

export function iconeItem(it: Pick<Item, "tipo" | "estilo">) {
  if (it.tipo === "arma") return it.estilo === "magia" ? "🔮" : it.estilo === "distancia" ? "🏹" : "🗡️";
  return { armadura: "🧱", escudo: "🫧", asas: "〰️", pendente: "🧬", anel: "💍" }[it.tipo] ?? "❔";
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
      <span className="absolute bottom-0 left-1 text-[9px] text-suave mono">T{it.tier}</span>
    </button>
  );
}

export function ItemDetalhe({ it }: { it: Item }) {
  return (
    <div>
      <div className="font-bold" style={{ color: corItem(it) }}>{it.titulo}</div>
      <div className="text-xs text-suave">Tier {it.tier} · requer poder {it.req} · vende por {it.venda} nutrientes</div>
      <ul className="mt-1 text-xs mono">{it.linhas.map((l) => <li key={l}>{l}</li>)}</ul>
      {it.extras.length > 0 && <ul className="mt-1 text-xs" style={{ color: "#3dffb0" }}>{it.extras.map((l) => <li key={l}>{l}</li>)}</ul>}
    </div>
  );
}
