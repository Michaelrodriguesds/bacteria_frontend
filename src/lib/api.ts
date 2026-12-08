export const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").trim().replace(/\/+$/, "");

const CHAVE = "bacteria_token";
export const getToken = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };
export const setToken = (t: string | null) => {
  try { t ? localStorage.setItem(CHAVE, t) : localStorage.removeItem(CHAVE); } catch { /* ignora */ }
};

export async function api<T>(caminho: string, opc: { método?: string; corpo?: unknown } = {}): Promise<T> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const t = getToken();
  if (t) headers["x-token"] = t;
  let r: Response;
  try {
    r = await fetch(`${API_BASE}/api${caminho}`, {
      method: opc.método ?? (opc.corpo ? "POST" : "GET"),
      headers,
      body: opc.corpo ? JSON.stringify(opc.corpo) : undefined,
    });
  } catch {
    throw new Error("Sem conexão com o servidor.");
  }
  const dados = await r.json().catch(() => ({}));
  if (!r.ok) {
    const d = (dados as { detail?: unknown }).detail;
    throw new Error(typeof d === "string" ? d : Array.isArray(d) ? "Confira os campos do formulário." : "Erro inesperado.");
  }
  return dados as T;
}

export function abrirWS(caminho: string): WebSocket {
  const base = API_BASE ? API_BASE.replace(/^http/, "ws") : `${location.protocol === "https:" ? "wss" : "ws"}://${location.host}`;
  return new WebSocket(`${base}/api${caminho}`);
}

export interface Stats {
  hp_max: number; dano: number; defesa: number; velocidade: number; skill_cd: number; skill_mult: number; regen: number;
  cd_ataque: number; ataques_por_s: number; folego_max: number; crit: number; exc: number; dd: number; reflexo: number; absorcao: number; nutr_pct: number;
}
export interface ClasseResumo { codigo: string; nome: string; papel: string; req_resets: number; liberada: boolean; descricao: string }
export interface Personagem {
  nome: string; classe: string; resets: number; pontos_abate: number; abate_necessario: number;
  nutrientes: number; custo_reset: number; ganha_pontos: number; pontos_livres: number;
  nivel: number; nivel_max: number; pontos_por_nivel: number; pontos_apos_reset: number; poder: number;
  base: { forca: number; agilidade: number; energia: number; vida: number };
  forca: number; agilidade: number; energia: number; vida: number; abates_total: number; abates_pvp: number;
  classe_info: { nome: string; papel: string; skill: string; ataque: string; descricao: string; forma: string; mu: string };
  classes: ClasseResumo[]; guilda: string | null; visual: string | null; vip: boolean; vip_ate: number;
  stats: Stats;
}
export interface Item {
  uid: string; tipo: string; tier: number; estilo?: string; nv: number; op: number; sorte: boolean; exc: string[];
  nome: string; titulo: string; linhas: string[]; extras: string[]; req: number; venda: number; full?: boolean;
  comp?: Comparacao;
}
/** Resultado de "e se eu equipar este item?" calculado pelo servidor. */
export interface Comparacao { veredito: "melhor" | "pior" | "igual" | "nao_pode"; slot: string; deltas: Record<string, number>; motivo: string | null; vazio: boolean; nota: number }
export interface Consumivel { codigo: string; nome: string; tipo: string; descricao: string; qtd: number }
export interface Bolsa {
  inventario: Item[]; equipado: Record<string, Item | null>; consumiveis: Consumivel[]; capacidade: number;
  nutrientes: number; poder: number; classe: string; stats: Stats; perto: string[]; msg?: string; ok?: boolean;
}
export interface Missao { id: string; titulo: string; alvo: number; progresso: number; pronta: boolean; resgatada: boolean; recompensa_texto: string }

export const NOME_SLOT: Record<string, string> = {
  arma: "Toxina (arma)", armadura: "Parede celular", escudo: "Cápsula", asas: "Flagelo (asas)",
  pendente: "Plasmídeo", anel1: "Pili 1", anel2: "Pili 2", mascote: "Mascote",
};
export const NOME_CLASSE: Record<string, string> = {
  staphylococcus: "Staphylococcus", clostridium: "Clostridium", lactobacillus: "Lactobacillus",
  pseudomonas: "Pseudomonas", myxococcus: "Myxococcus", bacillus: "Bacillus",
};
