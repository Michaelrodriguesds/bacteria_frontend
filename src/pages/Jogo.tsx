import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { abrirWS, getToken, setToken } from "../lib/api";
import { CORES_CHAO, CORES_DANO, desenharBalao, desenharChao, desenharEfeito, desenharJogador, desenharMonstro, desenharNpc, estagio, type Efeito } from "../lib/desenho";
import Bolsa from "../components/Bolsa";
import { ItemDetalhe, ItemTile } from "../components/Itens";
import { api, type Bolsa as TBolsa, type Item } from "../lib/api";
import NpcPainel from "../components/NpcPainel";

interface InfoMon { nome: string; r: number; chefe: boolean; zona: number; tier?: number }
interface InfoMapa { id: number; nome: string; req: number; zonas: [number, number][]; descricao: string }
interface Npc { cod: string; nome: string; icone: string; fala: string; x: number; y: number }
interface Mundo {
  l: number; a: number; seg: { x: number; y: number; r: number }; zonas: [number, number][];
  mons: Record<string, InfoMon>; npcs: Npc[]; dist_npc: number; skills: Record<string, { nome: string; tipo: string }>;
  mapas?: InfoMapa[];
}
interface Eu {
  x: number; y: number; hp: number; hm: number; cdS: number; cdSm: number; morto: number; inv: number; seg: number; pts: number; nut: number;
  nv: number; nvm: number; r: number; ab: number; abn: number; cl: string; as: number; vis: string; g: string;
  pot: Record<string, number>; bolsa: [number, number]; esc: number; ven: number;
  fol: number; folm: number; auto: number; autoS: number; arr: Record<string, number>; prot: number; lento: number;
  pt: { id: string; n: string; hp: number; hm: number; nv: number; r: number; l: number; m: number }[]; cv: string; fl: string; pe: number;
  mp?: number;
}
interface Snap {
  t: "snap"; eu: Eu; online: number; evt: string;
  jog: { id: string; n: string; x: number; y: number; hp: number; hm: number; r: number; nv: number; m: number; cl: string; as: number; g: string; vis: string; esc: number; pt: number; fl: string; pe: number }[];
  mon: { id: number; k: number; x: number; y: number; hp: number; hm: number; v: number; g: number; gd?: number; r?: number; n?: string }[];
  chao: { id: number; x: number; y: number; n: string; c: string; meu: number }[];
  fx: Omit<Efeito, "t">[];
  ev: { e: string; x?: number; y?: number; v?: number; tp?: string; f?: string; r?: number; pontos?: number; nutrientes?: number; nome?: string; por?: string; nv?: number; chefe?: number; msg?: string; cor?: string; grupo?: number; txt?: string; de?: string }[];
}
interface Flutuante { x: number; y: number; txt: string; cor: string; t: number; tam?: number; dur?: number }
interface Toast { id: number; txt: string; cor: string; ate: number }

const VISAO_W = 900;
const COR_ZONA: Record<number, string> = { 1: "#0a2028", 2: "#0c2230", 3: "#161a32", 4: "#21142e", 5: "#2a0f1e",
  6: "#24180c", 7: "#311c0a", 8: "#2a0e1c", 9: "#3a0f22", 10: "#0b2422", 11: "#06302c" };
// cada mapa tem seu clima: fundo, borda dos anéis e cor das partículas
const TEMA_MAPA: Record<number, { fundo: string; borda: string; part: string }> = {
  0: { fundo: "#0a0f1c", borda: "#1d4a55", part: "rgba(120,220,200,.07)" },
  1: { fundo: "#140c06", borda: "#6a3e14", part: "rgba(255,180,100,.08)" },
  2: { fundo: "#160610", borda: "#7a2246", part: "rgba(255,140,190,.08)" },
  3: { fundo: "#041414", borda: "#1f7a70", part: "rgba(160,255,240,.09)" },
};
const HUD0 = { hp: 0, hm: 1, cd: 0, cdm: 1, online: 0, pts: 0, nut: 0, morto: 0, seg: 0, nv: 1, nvm: 50, r: 0, ab: 0, abn: 1, pot: 0, bolsa: "0/48", evt: "", cl: "staphylococcus",
  fol: 100, folm: 100, arr: {} as Record<string, number>, prot: 0, lento: 0, cv: "", mp: 0 };
type Membro = Eu["pt"][number];
interface MsgChat { id: number; c: string; de: string; txt: string; item?: Item | null; para?: string | null }
interface LadoTroca { nome: string; itens: Item[]; nut: number; ok: boolean }
interface EstadoTroca { id: number; eu: LadoTroca; outro: LadoTroca }
const COR_CANAL: Record<string, string> = { perto: "#e6f6f3", geral: "#ffd84a", grupo: "#9be37a", guilda: "#7fe9ff", privado: "#ff8fc8", sistema: "#9fb8b4" };
const NOME_CANAL: Record<string, string> = { perto: "Perto", geral: "Geral", grupo: "Grupo", guilda: "Guilda", privado: "Privado", sistema: "Sistema" };
const FRASCOS: [string, string, string][] = [["arr_veneno", "☠️", "#a6ff3c"], ["arr_gelo", "❄️", "#9fe8ff"], ["arr_protecao", "🛡️", "#ffd84a"]];
const PARTICULAS = Array.from({ length: 420 }, (_, i) => ({ x: (i * 7919) % 3600, y: (i * 104729) % 2400, r: 1 + (i % 4) }));

export default function Jogo() {
  const nav = useNavigate();
  const cv = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState("Conectando…");
  const [erro, setErro] = useState("");
  const [hud, setHud] = useState(HUD0);
  const [vertical, setVertical] = useState(false);
  const [painel, setPainel] = useState<null | "bolsa" | string>(null); // "bolsa" ou código do NPC
  const [npcPerto, setNpcPerto] = useState<Npc | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [auto, setAuto] = useState(false);
  const [autoS, setAutoS] = useState(false);
  const [grupo, setGrupo] = useState<Membro[]>([]);
  const [perto, setPerto] = useState<{ id: string; n: string; nv: number; r: number; pt: number }[]>([]);
  const [nomeConvite, setNomeConvite] = useState("");
  const [chat, setChat] = useState<MsgChat[]>([]);
  const [chatAberto, setChatAberto] = useState(false);
  const [canal, setCanal] = useState("perto");
  const [txt, setTxt] = useState("");
  const [itemVisto, setItemVisto] = useState<Item | null>(null);
  const [troca, setTroca] = useState<EstadoTroca | null>(null);
  const [trocaConv, setTrocaConv] = useState("");
  const [trocaInv, setTrocaInv] = useState<Item[]>([]);
  const [trocaSel, setTrocaSel] = useState<string[]>([]);
  const [trocaNut, setTrocaNut] = useState("0");
  const pertoStr = useRef("");
  const grupoStr = useRef("");

  const ent = useRef<{ dx: number; dy: number; atk: boolean; skill: boolean; pot: boolean; auto: boolean; autoS: boolean; arr: string | null }>({ dx: 0, dy: 0, atk: false, skill: false, pot: false, auto: false, autoS: false, arr: null });
  const wsRef = useRef<WebSocket | null>(null);
  const [meuNome, setMeuNome] = useState("");
  const nomeRef = useRef("");
  const snap = useRef<Snap | null>(null);
  const mundo = useRef<Mundo | null>(null);
  const flut = useRef<Flutuante[]>([]);
  const efeitos = useRef<Efeito[]>([]);
  const pos = useRef({ x: 0, y: 0 });
  const joy = useRef<{ id: number; ox: number; oy: number } | null>(null);
  const [joyVis, setJoyVis] = useState({ ativo: false, x: 0, y: 0, kx: 0, ky: 0 });
  const teclas = useRef(new Set<string>());
  const rumo = useRef(new Map<string, { x: number; y: number; a: number }>());
  const brilhoNivel = useRef(0);
  const chegada = useRef(0);
  const base = useRef(new Map<string, { x: number; y: number }>());
  const rend = useRef(new Map<string, { x: number; y: number }>());
  const painelRef = useRef(painel); painelRef.current = painel;
  const npcRef = useRef<Npc | null>(null);

  const mandar = (obj: unknown) => { const ws = wsRef.current; if (ws?.readyState === 1) ws.send(JSON.stringify(obj)); };
  const enviarChat = () => { const t = txt.trim(); if (!t) return; mandar({ t: "chat", canal, txt: t }); setTxt(""); };
  const mostrarItem = (it: Item) => { mandar({ t: "chat", canal, item: it.uid }); setPainel(null); avisar(`Você mostrou ${it.titulo} no chat (${NOME_CANAL[canal]})`); };
  const trocaAcao = (acao: string, extra: Record<string, unknown> = {}) => mandar({ t: "troca", acao, ...extra });
  const party = (acao: string, alvo?: string) => {
    const ws = wsRef.current;
    if (ws?.readyState === 1) ws.send(JSON.stringify({ t: "party", acao, alvo }));
  };
  const avisar = (txt: string, cor = "#e6f6f3") => {
    const id = Math.random();
    setToasts((t) => [...t.slice(-3), { id, txt, cor, ate: Date.now() + 3000 }]);
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3000);
  };

  useEffect(() => {
    const avalia = () => setVertical(window.innerHeight > window.innerWidth);
    avalia(); window.addEventListener("resize", avalia);
    return () => window.removeEventListener("resize", avalia);
  }, []);

  // conexão
  useEffect(() => {
    let vivo = true; let ws: WebSocket; let tentativas = 0; let timer: number;
    const enviar = () => {
      if (ws?.readyState === 1) {
        const parado = painelRef.current !== null;
        ws.send(JSON.stringify({ t: "in", ...ent.current, ...(parado ? { dx: 0, dy: 0, atk: false } : {}) }));
      }
      ent.current.skill = false; ent.current.pot = false; ent.current.arr = null;
    };
    const conectar = () => {
      ws = abrirWS("/mundo/ws"); wsRef.current = ws;
      ws.onopen = () => ws.send(JSON.stringify({ token: getToken() }));
      ws.onmessage = (e) => {
        const m = JSON.parse(e.data);
        if (m.t === "ola") { mundo.current = m.mundo; setMeuNome(m.nome); nomeRef.current = m.nome; setStatus(""); tentativas = 0; }
        else if (m.t === "snap") {
          base.current = rend.current; chegada.current = performance.now(); // ponto de partida da suavização
          snap.current = m;
          const s = m as Snap;
          for (const f of s.fx) efeitos.current.push({ ...f, t: 0 });
          for (const ev of s.ev) {
            if (ev.e === "dano") flut.current.push({ x: ev.x! + (Math.random() - 0.5) * 16, y: ev.y! - 10, txt: String(ev.v), cor: CORES_DANO[ev.tp ?? "normal"] ?? "#fff", t: 0, tam: ev.tp === "exc" || ev.tp === "crit" ? 19 : 15 });
            else if (ev.e === "atingido") flut.current.push({ x: s.eu.x + (Math.random() - 0.5) * 20, y: s.eu.y - 14, txt: `-${ev.v}`, cor: ev.tp === "veneno" ? CORES_DANO.veneno : ev.tp === "reflexo" ? CORES_DANO.reflexo : CORES_DANO.recebido, t: 0, tam: 17 });
            else if (ev.e === "cura") flut.current.push({ x: s.eu.x + 14, y: s.eu.y - 20, txt: `+${ev.v}`, cor: CORES_DANO.cura, t: 0, tam: 17 });
            else if (ev.e === "nivel") { brilhoNivel.current = 1; flut.current.push({ x: s.eu.x, y: s.eu.y - 50, txt: `NÍVEL ${ev.nv}!  +${ev.pontos} pontos`, cor: "#ffd84a", t: 0, tam: 22, dur: 2 }); }
            else if (ev.e === "abate") flut.current.push({ x: s.eu.x, y: s.eu.y - 30, txt: ev.chefe ? `CHEFE DERROTADO! +${ev.pontos} abate +${ev.nutrientes}🧪` : ev.grupo ? `+${ev.pontos} abate (grupo)` : `+${ev.pontos} abate  +${ev.nutrientes}🧪`, cor: ev.grupo ? "#9be37a" : "#34f0c0", t: 0, tam: ev.chefe ? 20 : undefined, dur: ev.chefe ? 2.5 : undefined });
            else if (ev.e === "cansado") { avisar("Cansado! Pare de atacar um pouco para recuperar o fôlego", "#ffb347"); flut.current.push({ x: s.eu.x, y: s.eu.y - 26, txt: "CANSADO", cor: "#ffb347", t: 0, tam: 16 }); }
            else if (ev.e === "status") flut.current.push({ x: ev.x!, y: ev.y! - 30, txt: ev.txt ?? "", cor: ev.cor === "gelo" ? "#9fe8ff" : CORES_DANO.veneno, t: 0, tam: 16, dur: 1.4 });
            else if (ev.e === "convite") avisar(`${ev.de} te convidou para o grupo`, "#9be37a");
            else if (ev.e === "abate_pvp") flut.current.push({ x: s.eu.x, y: s.eu.y - 30, txt: `Derrotou ${ev.nome}${ev.pontos ? ` +${ev.pontos}` : ""}`, cor: "#ffc84a", t: 0 });
            else if (ev.e === "morreu") flut.current.push({ x: s.eu.x, y: s.eu.y - 30, txt: `Caiu para ${ev.por}`, cor: "#ff4f93", t: 0 });
            else if (ev.e === "pegou") avisar(`Pegou: ${ev.nome}`, CORES_CHAO[ev.cor ?? "item"]);
            else if (ev.e === "aviso") avisar(ev.msg ?? "", "#ffd84a");
            else if (ev.e === "mapa") { avisar(`Você chegou em ${ev.nome}`, "#7fe9ff"); flut.current.push({ x: s.eu.x, y: s.eu.y - 60, txt: `🗺️ ${ev.nome}`, cor: "#7fe9ff", t: 0, tam: 24, dur: 2.5 }); }
          }
          const eu = s.eu; const mu = mundo.current;
          const pot = Object.values(eu.pot ?? {}).reduce((a, b) => a + b, 0);
          setHud({ hp: eu.hp, hm: eu.hm, cd: eu.cdS, cdm: eu.cdSm, online: s.online, pts: eu.pts, nut: eu.nut, morto: eu.morto, seg: eu.seg, nv: eu.nv, nvm: eu.nvm, r: eu.r, ab: eu.ab, abn: eu.abn, pot, bolsa: `${eu.bolsa?.[0]}/${eu.bolsa?.[1]}`, evt: s.evt, cl: eu.cl,
            fol: eu.fol ?? 100, folm: eu.folm ?? 100, arr: eu.arr ?? {}, prot: eu.prot, lento: eu.lento, cv: eu.cv ?? "", mp: eu.mp ?? 0 });
          const gs = JSON.stringify(eu.pt ?? []);
          if (gs !== grupoStr.current) { grupoStr.current = gs; setGrupo(eu.pt ?? []); }
          const lista = s.jog.filter((o) => !o.m).map((o) => ({ id: o.id, n: o.n, nv: o.nv, r: o.r, pt: o.pt }));
          const ps = JSON.stringify(lista);
          if (ps !== pertoStr.current) { pertoStr.current = ps; setPerto(lista); }
          if (mu) {
            const n = mu.npcs.find((x) => Math.hypot(x.x - eu.x, x.y - eu.y) <= mu.dist_npc) ?? null;
            if (n?.cod !== npcRef.current?.cod) { npcRef.current = n; setNpcPerto(n); }
          }
        } else if (m.t === "chat") {
          setChat((c) => [...c.slice(-39), { ...m, id: Math.random() }]);
        } else if (m.t === "troca") {
          setTroca((antes) => {
            if (!antes) { // abriu agora: carrega minha bolsa
              api<TBolsa>("/inventario").then((b) => setTrocaInv(b.inventario)).catch(() => {});
              setTrocaSel([]); setTrocaNut("0"); setTrocaConv("");
            }
            return m;
          });
        } else if (m.t === "troca_convite") { setTrocaConv(m.de); avisar(`${m.de} quer trocar itens com você`, "#ffd84a");
        } else if (m.t === "troca_fim") { setTroca(null); avisar(m.msg, "#ffd84a");
        } else if (m.t === "troca_aviso" || m.t === "aviso") { avisar(m.msg, "#ffd84a");
        } else if (m.t === "erro") {
          setErro(m.msg); vivo = false;
          if (/inválida/i.test(m.msg)) { setToken(null); nav("/"); }
        }
      };
      ws.onclose = () => {
        if (!vivo) return;
        setStatus("Reconectando…"); tentativas++;
        timer = window.setTimeout(conectar, Math.min(5000, 600 * tentativas));
      };
    };
    conectar();
    const iv = window.setInterval(enviar, 50);
    return () => { vivo = false; clearInterval(iv); clearTimeout(timer); ws?.close(); };
  }, [nav]);

  // teclado (PC)
  useEffect(() => {
    const calc = () => {
      const t = teclas.current;
      const dx = (t.has("d") || t.has("arrowright") ? 1 : 0) - (t.has("a") || t.has("arrowleft") ? 1 : 0);
      const dy = (t.has("s") || t.has("arrowdown") ? 1 : 0) - (t.has("w") || t.has("arrowup") ? 1 : 0);
      if (!joy.current) { ent.current.dx = dx; ent.current.dy = dy; }
      ent.current.atk = t.has(" ") || t.has("j");
      if (t.has("k")) ent.current.skill = true;
    };
    const dn = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (k === "enter") { setChatAberto(true); return; }
      if (k === "q" || k === "p") ent.current.pot = true;
      if (k === "1") ent.current.arr = "arr_veneno";
      if (k === "2") ent.current.arr = "arr_gelo";
      if (k === "3") ent.current.arr = "arr_protecao";
      if (k === "r") setAuto((v) => { ent.current.auto = !v; return !v; });
      if (k === "g") setPainel((p) => (p === "grupo" ? null : "grupo"));
      if (k === "i" || k === "b") setPainel((p) => (p === "bolsa" ? null : "bolsa"));
      if (k === "e" && npcRef.current) setPainel((p) => (p ? null : npcRef.current!.cod));
      if (k === "escape") setPainel(null);
      teclas.current.add(k); calc();
    };
    const up = (e: KeyboardEvent) => { teclas.current.delete(e.key.toLowerCase()); calc(); };
    window.addEventListener("keydown", dn); window.addEventListener("keyup", up);
    return () => { window.removeEventListener("keydown", dn); window.removeEventListener("keyup", up); };
  }, []);

  // desenho
  useEffect(() => {
    const c = cv.current!; const g = c.getContext("2d")!; let raf = 0; let ult = performance.now();
    const ajusta = () => { const dpr = Math.min(2, window.devicePixelRatio || 1); c.width = c.clientWidth * dpr; c.height = c.clientHeight * dpr; };
    ajusta(); window.addEventListener("resize", ajusta);
    const quadro = (agora: number) => {
      const dt = Math.min(0.1, (agora - ult) / 1000); ult = agora;
      const w = c.width, h = c.height; const esc = w / VISAO_W; const t = agora / 1000;
      g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#06141a"; g.fillRect(0, 0, w, h);
      const s = snap.current; const mu = mundo.current;
      if (s && mu) {
        // Suavização: o servidor manda posições 10x por segundo; aqui desenhamos o caminho entre
        // a posição anterior e a nova, para nada "pular" na tela.
        const alfa = Math.min(1, (agora - chegada.current) / 100);
        const novoRend = new Map<string, { x: number; y: number }>();
        const ip = (chave: string, x: number, y: number): [number, number] => {
          const b0 = base.current.get(chave);
          let px = x, py = y;
          if (b0 && Math.abs(b0.x - x) < 250 && Math.abs(b0.y - y) < 250) { px = b0.x + (x - b0.x) * alfa; py = b0.y + (y - b0.y) * alfa; }
          novoRend.set(chave, { x: px, y: py });
          return [px, py];
        };
        const [ex, ey] = ip("eu", s.eu.x, s.eu.y);
        const k = 1 - Math.pow(0.002, dt);
        pos.current.x += (ex - pos.current.x) * k; pos.current.y += (ey - pos.current.y) * k;
        if (Math.abs(pos.current.x - ex) > 300 || Math.abs(pos.current.y - ey) > 300) pos.current = { x: ex, y: ey };
        const cx = pos.current.x, cy = pos.current.y;
        g.setTransform(esc, 0, 0, esc, w / 2 - cx * esc, h / 2 - cy * esc);
        const virar = (chave: string, x: number, y: number) => {
          const r0 = rumo.current.get(chave);
          if (!r0) { rumo.current.set(chave, { x, y, a: 0 }); return 0; }
          const dx = x - r0.x, dy = y - r0.y;
          if (dx * dx + dy * dy > 4) { r0.a = Math.atan2(dy, dx); r0.x = x; r0.y = y; }
          return r0.a;
        };
        // mapa (cada camada tem seus anéis e cores)
        const mp = s.eu.mp ?? 0;
        const zonas = mu.mapas?.[mp]?.zonas ?? mu.zonas;
        const tema = TEMA_MAPA[mp] ?? TEMA_MAPA[0];
        g.fillStyle = tema.fundo; g.fillRect(0, 0, mu.l, mu.a);
        for (const [r, tier] of [...zonas].reverse()) {
          g.beginPath(); g.arc(mu.seg.x, mu.seg.y, r, 0, 7); g.fillStyle = COR_ZONA[tier] ?? "#0a2028"; g.fill();
          g.strokeStyle = tema.borda; g.lineWidth = 3; g.stroke();
        }
        g.fillStyle = tema.part;
        for (const p of PARTICULAS) if (Math.abs(p.x - cx) < 700 && Math.abs(p.y - cy) < 500) { g.beginPath(); g.arc(p.x, p.y, p.r, 0, 7); g.fill(); }
        g.font = "bold 16px sans-serif"; g.textAlign = "center"; g.fillStyle = "rgba(230,246,243,.28)";
        let interno = mu.seg.r;
        for (const [r, tier] of zonas) {
          const nomes = Object.values(mu.mons).filter((m) => m.zona === tier && !m.chefe).map((m) => m.nome).join(" · ");
          g.fillText(`Zona ${tier} — ${nomes}`, mu.seg.x, mu.seg.y - interno - 14);
          interno = r;
        }
        g.beginPath(); g.arc(mu.seg.x, mu.seg.y, mu.seg.r, 0, 7);
        g.fillStyle = "rgba(52,240,192,.08)"; g.fill(); g.strokeStyle = "#34f0c0"; g.lineWidth = 3; g.setLineDash([10, 10]); g.stroke(); g.setLineDash([]);
        g.fillStyle = "rgba(52,240,192,.5)"; g.fillText("ZONA SEGURA", mu.seg.x, mu.seg.y - mu.seg.r + 26);
        if (mu.mapas?.[mp]) { g.font = "bold 22px sans-serif"; g.fillStyle = "rgba(230,246,243,.35)"; g.fillText(mu.mapas[mp].nome.toUpperCase(), mu.seg.x, mu.seg.y - mu.seg.r - 50); }
        g.strokeStyle = "#ff4f93"; g.lineWidth = 4; g.strokeRect(0, 0, mu.l, mu.a);
        // NPCs
        for (const n of mu.npcs) desenharNpc(g, n.x, n.y, n.icone, n.nome, t, npcRef.current?.cod === n.cod);
        // itens no chão
        for (const it of s.chao ?? []) desenharChao(g, it.x, it.y, it.c, it.n, !!it.meu, t);
        // monstros
        for (const m of s.mon) {
          const info = mu.mons[String(m.k)]; const r = m.r ?? info?.r ?? 16;
          const [mx_, my_] = ip(`m${m.id}`, m.x, m.y);
          desenharMonstro(g, m.k, mx_, my_, r, virar(`m${m.id}`, mx_, my_), t, m.id, !!m.v, !!m.g, !!m.gd);
          if (m.gd) { g.font = "bold 13px sans-serif"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(`★ ${m.n}`, mx_, my_ - r - 20); g.fillStyle = "#ffd84a"; g.fillText(`★ ${m.n}`, mx_, my_ - r - 20); }
          const lb = info?.chefe ? 120 : Math.max(30, r * 1.6);
          barra(g, mx_, my_ - r - (info?.chefe ? 22 : 12), lb, m.hp / m.hm, info?.chefe ? "#ff3d7f" : "#ff4f93");
          if (info && !m.gd && (info.zona >= 3 || info.chefe)) {
            g.font = info.chefe ? "bold 18px sans-serif" : "bold 11px sans-serif"; g.textAlign = "center";
            g.fillStyle = info.chefe ? "#ff8fb5" : "rgba(230,246,243,.85)"; g.fillText(info.nome, mx_, my_ - r - (info.chefe ? 30 : 17));
          }
        }
        // outros jogadores
        const baloes: [number, number, string][] = [];
        for (const o of s.jog) {
          if (o.m) continue;
          const [ox, oy] = ip(o.id, o.x, o.y);
          desenharJogador(g, ox, oy, o.r, false, virar(o.id, ox, oy), t, o.cl, o.as, o.vis, !!o.esc, o.pe);
          const ro = estagio(o.r).raio;
          barra(g, ox, oy - ro - 14, 36, o.hp / o.hm, "#5ad7ff");
          g.fillStyle = o.pt ? "#9be37a" : "#e6f6f3"; g.font = o.pt ? "bold 12px sans-serif" : "12px sans-serif"; g.textAlign = "center";
          g.fillText(`${o.pt ? "👥 " : ""}${o.g ? `[${o.g}] ` : ""}${o.n} · Nv ${o.nv} · R${o.r}`, ox, oy - ro - 20);
          if (o.fl) baloes.push([ox, oy - ro - 36, o.fl]);
        }
        // eu
        if (!s.eu.morto) {
          const re = estagio(s.eu.r).raio;
          g.globalAlpha = s.eu.inv ? 0.5 + 0.5 * Math.sin(agora / 80) : 1;
          desenharJogador(g, ex, ey, s.eu.r, true, virar("eu", ex, ey), t, s.eu.cl, s.eu.as, s.eu.vis, !!s.eu.esc, s.eu.pe);
          g.globalAlpha = 1;
          if (s.eu.prot) { g.beginPath(); g.arc(ex, ey, re * 1.9 + Math.sin(t * 5) * 2, 0, 7); g.strokeStyle = "rgba(255,216,74,.7)"; g.lineWidth = 3; g.stroke(); }
          if (s.eu.lento) { g.beginPath(); g.arc(ex, ey, re * 1.4, 0, 7); g.fillStyle = "rgba(159,232,255,.25)"; g.fill(); }
          barra(g, ex, ey - re - 14, 40, s.eu.hp / s.eu.hm, "#34f0c0");
          // meu nome (como no MU)
          g.font = "bold 12px sans-serif"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.75)";
          const meu = `${s.eu.g ? `[${s.eu.g}] ` : ""}${nomeRef.current} · Nv ${s.eu.nv} · R${s.eu.r}`;
          g.strokeText(meu, ex, ey - re - 20); g.fillStyle = "#5dfbd4"; g.fillText(meu, ex, ey - re - 20);
          if (s.eu.fl) baloes.push([ex, ey - re - 36, s.eu.fl]);
          if (brilhoNivel.current > 0) {
            brilhoNivel.current = Math.max(0, brilhoNivel.current - dt * 0.8);
            g.beginPath(); g.arc(ex, ey, re + (1 - brilhoNivel.current) * 90, 0, 7);
            g.strokeStyle = `rgba(255,216,74,${brilhoNivel.current})`; g.lineWidth = 6; g.stroke();
          }
        }
        for (const [bx, by, txt] of baloes) desenharBalao(g, bx, by, txt);
        rend.current = novoRend;
        // efeitos (tiros, cortes, áreas)
        efeitos.current = efeitos.current.filter((e) => (e.t += dt) < 0.35);
        for (const e of efeitos.current) desenharEfeito(g, e);
        // textos flutuantes
        g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.75)";
        flut.current = flut.current.filter((f) => (f.t += dt) < (f.dur ?? 1.1));
        for (const f of flut.current) {
          const dur = f.dur ?? 1.1;
          g.globalAlpha = 1 - f.t / dur; g.font = `bold ${f.tam ?? 15}px sans-serif`;
          g.strokeText(f.txt, f.x, f.y - f.t * 40); g.fillStyle = f.cor; g.fillText(f.txt, f.x, f.y - f.t * 40);
        }
        g.globalAlpha = 1;
        // minimapa
        const dpr = w / c.clientWidth; const mw = 132 * dpr, mh = (mw * mu.a) / mu.l;
        const mx = w - mw - 10 * dpr, my = 52 * dpr, me = mw / mu.l;
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.fillStyle = "rgba(0,0,0,.55)"; g.fillRect(mx - 3, my - 3, mw + 6, mh + 6);
        g.save(); g.beginPath(); g.rect(mx, my, mw, mh); g.clip();
        for (const [r, tier] of [...zonas].reverse()) {
          g.beginPath(); g.arc(mx + mu.seg.x * me, my + mu.seg.y * me, r * me, 0, 7); g.fillStyle = COR_ZONA[tier]; g.fill();
          g.strokeStyle = "rgba(60,140,150,.6)"; g.lineWidth = 1; g.stroke();
        }
        g.beginPath(); g.arc(mx + mu.seg.x * me, my + mu.seg.y * me, mu.seg.r * me, 0, 7); g.fillStyle = "rgba(52,240,192,.35)"; g.fill();
        for (const m of s.mon) if (m.gd) { g.fillStyle = "#ffd84a"; g.beginPath(); g.arc(mx + m.x * me, my + m.y * me, 3.5 * dpr, 0, 7); g.fill(); }
        for (const m of s.mon) if (mu.mons[String(m.k)]?.chefe) { g.fillStyle = "#ff3d7f"; g.beginPath(); g.arc(mx + m.x * me, my + m.y * me, 4 * dpr, 0, 7); g.fill(); }
        g.fillStyle = "#7fdcff"; for (const o of s.jog) g.fillRect(mx + o.x * me - dpr, my + o.y * me - dpr, 2.5 * dpr, 2.5 * dpr);
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(mx + s.eu.x * me, my + s.eu.y * me, 3 * dpr, 0, 7); g.fill();
        g.restore();
      }
      raf = requestAnimationFrame(quadro);
    };
    raf = requestAnimationFrame(quadro);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", ajusta); };
  }, []);

  // joystick
  const RAIO_JOY = 56;
  const joyDown = (e: React.PointerEvent) => {
    if (joy.current) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    const r = (e.currentTarget as HTMLElement).getBoundingClientRect();
    joy.current = { id: e.pointerId, ox: e.clientX, oy: e.clientY };
    setJoyVis({ ativo: true, x: e.clientX - r.left, y: e.clientY - r.top, kx: 0, ky: 0 });
  };
  const joyMove = (e: React.PointerEvent) => {
    const j = joy.current; if (!j || j.id !== e.pointerId) return;
    let dx = (e.clientX - j.ox) / RAIO_JOY, dy = (e.clientY - j.oy) / RAIO_JOY;
    const n = Math.hypot(dx, dy); if (n > 1) { dx /= n; dy /= n; }
    ent.current.dx = dx; ent.current.dy = dy;
    setJoyVis((v) => ({ ...v, kx: dx * RAIO_JOY, ky: dy * RAIO_JOY }));
  };
  const joyUp = (e: React.PointerEvent) => {
    if (joy.current?.id !== e.pointerId) return;
    joy.current = null; ent.current.dx = 0; ent.current.dy = 0; setJoyVis({ ativo: false, x: 0, y: 0, kx: 0, ky: 0 });
  };

  const btn = (nome: React.ReactNode, cls: string, down: () => void, up?: () => void) => (
    <button className={`select-none touch-none rounded-full font-bold text-[#04201b] ${cls}`}
      onPointerDown={(e) => { e.preventDefault(); down(); }} onPointerUp={up} onPointerCancel={up} onPointerLeave={up}>{nome}</button>
  );

  return (
    <div className="fixed inset-0 bg-fundo overflow-hidden select-none touch-none" style={{ paddingBottom: "env(safe-area-inset-bottom)" }}>
      <canvas ref={cv} className="absolute inset-0 w-full h-full" />
      {/* HUD */}
      <div className="absolute top-2 left-2 right-2 flex items-start gap-2 pointer-events-none text-xs">
        <div className="bg-black/50 rounded-lg px-2.5 py-1.5 min-w-[170px]">
          <div className="flex justify-between font-bold"><span className="text-ambar">Nv {hud.nv}{hud.nv >= hud.nvm ? " (máx)" : ""}</span><span className="text-teal">{hud.r} resets</span></div>
          <div className="mt-1 h-2.5 rounded bg-painel2 overflow-hidden"><div className="h-full bg-[#ff4f5e]" style={{ width: `${(hud.hp / hud.hm) * 100}%` }} /></div>
          <div className="mono mt-0.5">{hud.hp}/{hud.hm} {hud.seg ? "· zona segura" : ""}</div>
          <div className="mt-1 h-1.5 rounded bg-painel2 overflow-hidden"><div className="h-full bg-ambar" style={{ width: `${Math.min(100, (hud.ab / hud.abn) * 100)}%` }} /></div>
          <div className="mono mt-0.5 text-[10px] text-suave">abate {hud.ab}/{hud.abn}{hud.ab >= hud.abn ? " · pronto p/ reset!" : ""}</div>
          <div className="mt-1 h-1.5 rounded bg-painel2 overflow-hidden"><div className="h-full transition-all" style={{ width: `${(hud.fol / hud.folm) * 100}%`, background: hud.fol < 20 ? "#ffb347" : "#9be37a" }} /></div>
          <div className="mono mt-0.5 text-[10px]" style={{ color: hud.fol < 20 ? "#ffb347" : "#9be37a" }}>fôlego {hud.fol}/{hud.folm}{hud.fol < 20 ? " · cansado" : ""}</div>
          {grupo.length > 0 && (
            <div className="mt-1.5 border-t border-borda pt-1 flex flex-col gap-0.5">
              {grupo.map((m) => (
                <div key={m.id} className="text-[10px]">
                  <div className="flex justify-between"><span className="text-[#9be37a] font-bold truncate">{m.l ? "👑 " : ""}{m.n}</span><span className="mono text-suave">Nv{m.nv}·R{m.r}</span></div>
                  <div className="h-1 rounded bg-painel2 overflow-hidden"><div className="h-full bg-[#9be37a]" style={{ width: `${m.m ? 0 : (m.hp / m.hm) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
        </div>
        <div className="bg-black/50 rounded-lg px-2.5 py-1.5 mono">+{hud.pts} abate · +{hud.nut}🧪</div>
        <div className="flex-1" />
        <div className="bg-black/50 rounded-lg px-2.5 py-1.5 mono">{hud.online} online</div>
        <Link to="/conta" className="pointer-events-auto bg-black/50 rounded-lg px-2.5 py-1.5 font-bold">Sair</Link>
      </div>
      <button className="absolute right-2 top-[150px] z-10 bg-black/60 rounded-lg px-2.5 py-1 text-[11px] font-bold text-[#7fe9ff] whitespace-nowrap" onClick={() => setPainel("mapas")}>
        🗺️ {mundo.current?.mapas?.[hud.mp]?.nome ?? "Mapas"} ▾
      </button>
      {hud.evt && <div className="absolute top-14 left-1/2 -translate-x-1/2 pointer-events-none"><div className="bg-[#ffd84a] text-[#3a2a00] font-bold rounded-full px-4 py-1 text-xs shadow-lg animate-pulse">⚡ EVENTO: {hud.evt}</div></div>}
      <div className="absolute top-24 left-1/2 -translate-x-1/2 flex flex-col items-center gap-1 pointer-events-none">
        {toasts.map((t) => <div key={t.id} className="bg-black/70 rounded-full px-3 py-1 text-xs font-bold" style={{ color: t.cor }}>{t.txt}</div>)}
      </div>
      {/* chat: últimas mensagens */}
      <div className="absolute left-3 bottom-[3.6rem] w-[min(360px,46%)] flex flex-col gap-0.5 pointer-events-none z-10">
        {chat.slice(chatAberto ? -12 : -5).map((m) => (
          <div key={m.id} className="text-[11px] leading-snug bg-black/45 rounded px-1.5 py-0.5 break-words" style={{ color: COR_CANAL[m.c] ?? "#fff" }}>
            {m.c !== "perto" && <b>[{NOME_CANAL[m.c]}] </b>}
            {m.de && <b>{m.de}{m.para ? ` → ${m.para}` : ""}: </b>}{m.txt}
            {m.item && <button className="pointer-events-auto ml-1 underline font-bold" style={{ color: m.item.full ? "#ff9cf0" : m.item.exc?.length ? "#3dffb0" : "#fff" }} onClick={() => setItemVisto(m.item!)}>[{m.item.titulo}]</button>}
          </div>
        ))}
      </div>
      {chatAberto && (
        <div className="absolute top-2 left-1/2 -translate-x-1/2 z-30 w-[min(560px,92%)] flex gap-1.5 bg-painel border border-borda rounded-xl p-1.5 shadow-lg">
          <select className="bg-painel2 rounded-lg text-xs px-1.5" value={canal} onChange={(e) => setCanal(e.target.value)}>
            {["perto", "geral", "grupo", "guilda"].map((c) => <option key={c} value={c}>{NOME_CANAL[c]}</option>)}
          </select>
          <input autoFocus className="campo !py-1.5 text-sm flex-1" maxLength={120} placeholder="Mensagem (use @nome para privado)" value={txt}
            onChange={(e) => setTxt(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") enviarChat(); if (e.key === "Escape") setChatAberto(false); }} />
          <button className="btn !min-h-0 !py-1.5 !px-3 text-sm" onClick={enviarChat}>Enviar</button>
          <button className="btn btn-ghost !min-h-0 !py-1.5 !px-2.5 text-sm" onClick={() => setChatAberto(false)}>✕</button>
        </div>
      )}
      {itemVisto && (
        <div className="absolute inset-0 z-40 grid place-items-center bg-black/40" onClick={() => setItemVisto(null)}>
          <div className="bg-painel border border-borda rounded-xl p-3 max-w-sm" onClick={(e) => e.stopPropagation()}>
            <ItemDetalhe it={itemVisto} />
            <button className="btn btn-ghost w-full mt-2 !min-h-0 !py-2" onClick={() => setItemVisto(null)}>Fechar</button>
          </div>
        </div>
      )}
      {trocaConv && !troca && (
        <div className="absolute top-48 left-1/2 -translate-x-1/2 z-20 bg-painel border border-ambar rounded-xl px-3 py-2 text-sm flex items-center gap-2 shadow-lg">
          <span>🔁 <b>{trocaConv}</b> quer trocar itens</span>
          <button className="btn !min-h-0 !py-1.5 !px-3 text-xs" onClick={() => { trocaAcao("aceitar"); setTrocaConv(""); }}>Aceitar</button>
          <button className="btn btn-ghost !min-h-0 !py-1.5 !px-3 text-xs" onClick={() => { trocaAcao("recusar"); setTrocaConv(""); }}>Recusar</button>
        </div>
      )}
      {troca && (
        <div className="absolute inset-0 z-40 bg-black/55 grid place-items-center p-2" onPointerDown={(e) => e.stopPropagation()}>
          <div className="bg-painel border border-ambar rounded-2xl p-3 w-full max-w-3xl max-h-full overflow-auto touch-auto select-text">
            <div className="flex items-center justify-between gap-2">
              <div className="font-bold text-lg">🔁 Troca com {troca.outro.nome}</div>
              <button className="btn btn-ghost !min-h-0 !py-1.5" onClick={() => trocaAcao("cancelar")}>Cancelar</button>
            </div>
            <div className="mt-2 grid sm:grid-cols-2 gap-3">
              <div className={`rounded-xl p-2.5 bg-painel2 ${troca.eu.ok ? "ring-2 ring-teal" : ""}`}>
                <div className="rotulo">Você oferece {troca.eu.ok && <span className="text-teal">✓ confirmado</span>}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {trocaInv.map((it) => <ItemTile key={it.uid} it={it} pequeno ativo={trocaSel.includes(it.uid)}
                    onClick={() => setTrocaSel((v) => v.includes(it.uid) ? v.filter((x) => x !== it.uid) : v.length < 8 ? [...v, it.uid] : v)} />)}
                  {trocaInv.length === 0 && <span className="text-xs text-suave">Sua bolsa está vazia (itens equipados não entram).</span>}
                </div>
                <label className="mt-2 text-xs text-suave flex items-center gap-2">Nutrientes
                  <input className="campo !py-1 text-sm w-28" inputMode="numeric" value={trocaNut} onChange={(e) => setTrocaNut(e.target.value.replace(/\D/g, ""))} /></label>
                <button className="btn btn-ghost w-full mt-2 !min-h-0 !py-2 text-sm" onClick={() => trocaAcao("oferecer", { uids: trocaSel, nut: Number(trocaNut || 0) })}>Atualizar minha oferta</button>
                <div className="mt-1 text-[11px] text-suave">Na mesa agora: {troca.eu.itens.length} item(ns) + {troca.eu.nut} nutrientes</div>
              </div>
              <div className={`rounded-xl p-2.5 bg-painel2 ${troca.outro.ok ? "ring-2 ring-teal" : ""}`}>
                <div className="rotulo">{troca.outro.nome} oferece {troca.outro.ok && <span className="text-teal">✓ confirmado</span>}</div>
                <div className="mt-1.5 flex flex-wrap gap-1.5">
                  {troca.outro.itens.map((it) => <ItemTile key={it.uid} it={it} pequeno onClick={() => setItemVisto(it)} />)}
                  {troca.outro.itens.length === 0 && <span className="text-xs text-suave">Nenhum item ainda.</span>}
                </div>
                <div className="mt-2 text-sm">+ <b className="mono text-ambar">{troca.outro.nut}</b> nutrientes</div>
                <p className="mt-1 text-[11px] text-suave">Toque num item para ver os detalhes.</p>
              </div>
            </div>
            <button className="btn w-full mt-3" disabled={troca.eu.ok} onClick={() => trocaAcao("confirmar")}>{troca.eu.ok ? "Esperando o outro confirmar…" : "Confirmar troca"}</button>
            <p className="mt-1.5 text-[11px] text-suave">Se alguém mudar a oferta, os dois precisam confirmar de novo. A troca só acontece quando os dois confirmam.</p>
          </div>
        </div>
      )}
      {hud.cv && (
        <div className="absolute top-36 left-1/2 -translate-x-1/2 z-20 bg-painel border border-[#9be37a] rounded-xl px-3 py-2 text-sm flex items-center gap-2 shadow-lg">
          <span>👥 <b>{hud.cv}</b> te convidou para o grupo</span>
          <button className="btn !min-h-0 !py-1.5 !px-3 text-xs" onClick={() => party("aceitar")}>Aceitar</button>
          <button className="btn btn-ghost !min-h-0 !py-1.5 !px-3 text-xs" onClick={() => party("recusar")}>Recusar</button>
        </div>
      )}
      {hud.morto ? <div className="absolute inset-0 grid place-items-center pointer-events-none"><div className="bg-black/60 rounded-xl px-5 py-3 text-lg font-bold text-magenta">Você caiu… renascendo na zona segura (não perdeu nada)</div></div> : null}
      {(status || erro) && <div className="absolute inset-0 grid place-items-center bg-black/60 z-30"><div className="card text-center">{erro || status}{erro && <div className="mt-3"><Link to="/conta" className="btn">Voltar</Link></div>}</div></div>}
      {vertical && <div className="absolute inset-x-0 top-14 text-center"><span className="bg-black/60 rounded-full px-3 py-1.5 text-xs">Gire o celular para jogar melhor ↻</span></div>}

      {/* controles */}
      <div className="absolute left-0 bottom-0 w-1/2 h-3/5 touch-none" onPointerDown={joyDown} onPointerMove={joyMove} onPointerUp={joyUp} onPointerCancel={joyUp}>
        {joyVis.ativo ? (
          <div className="absolute rounded-full border-2 border-teal/60 bg-teal/10" style={{ width: RAIO_JOY * 2, height: RAIO_JOY * 2, left: joyVis.x - RAIO_JOY, top: joyVis.y - RAIO_JOY }}>
            <div className="absolute rounded-full bg-teal/70" style={{ width: 44, height: 44, left: RAIO_JOY - 22 + joyVis.kx, top: RAIO_JOY - 22 + joyVis.ky }} />
          </div>
        ) : chat.length === 0 ? <div className="absolute left-8 bottom-16 text-xs text-suave/70 pointer-events-none">Toque e arraste para mover</div> : null}
      </div>
      <div className="absolute left-3 bottom-3 flex gap-2 z-10" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
        <button className="bg-black/60 rounded-xl px-3 py-2 text-xs font-bold" onClick={() => setPainel("bolsa")}>🎒 Bolsa <span className="mono text-suave">{hud.bolsa}</span></button>
        <button className="bg-black/60 rounded-xl px-3 py-2 text-xs font-bold" onClick={() => setChatAberto((v) => !v)}>💬 Chat</button>
        <button className="bg-black/60 rounded-xl px-3 py-2 text-xs font-bold" onClick={() => setPainel("grupo")}>👥 Grupo{grupo.length ? ` (${grupo.length})` : ""}</button>
        {npcPerto && <button className="bg-[#ffd84a] text-[#3a2a00] rounded-xl px-3 py-2 text-xs font-bold animate-pulse" onClick={() => setPainel(npcPerto.cod)}>{npcPerto.icone} Falar com {npcPerto.nome}</button>}
      </div>
      <div className="absolute right-4 bottom-[10rem] flex gap-2 z-10">
        {FRASCOS.map(([cod, ic, cor]) => (
          <button key={cod} className="w-11 h-11 rounded-full bg-black/60 border-2 text-sm leading-none select-none touch-none" style={{ borderColor: (hud.arr[cod] ?? 0) > 0 ? cor : "#2a4a52", opacity: (hud.arr[cod] ?? 0) > 0 ? 1 : 0.5 }}
            onPointerDown={(e) => { e.preventDefault(); ent.current.arr = cod; }}>
            {ic}<div className="text-[9px] mono">{hud.arr[cod] ?? 0}</div>
          </button>
        ))}
      </div>
      <div className="absolute right-4 bottom-4 flex items-end gap-3" style={{ marginBottom: "env(safe-area-inset-bottom)" }}>
        {btn(<span className="text-xs leading-tight">🧪<br />{hud.pot}</span>, `w-14 h-14 ${hud.pot ? "bg-[#ff8fc8]" : "bg-painel2 !text-suave"}`, () => { ent.current.pot = true; })}
        <div className="relative">
          <button className={`absolute -top-7 left-1/2 -translate-x-1/2 rounded-full px-2 py-0.5 text-[10px] font-bold select-none touch-none ${autoS ? "bg-ambar text-black" : "bg-black/60 text-suave"}`}
            onPointerDown={(e) => { e.preventDefault(); setAutoS((v) => { ent.current.autoS = !v; return !v; }); }}>AUTO</button>
          {btn(hud.cd > 0 ? <span className="mono text-lg text-texto">{Math.ceil(hud.cd)}</span> : "Habil.", `w-16 h-16 text-sm ${hud.cd > 0 ? "bg-painel2" : "bg-ambar"}`, () => { ent.current.skill = true; })}
        </div>
        <div className="relative">
          <button className={`absolute -top-7 left-1/2 -translate-x-1/2 rounded-full px-3 py-0.5 text-[11px] font-bold whitespace-nowrap select-none touch-none ${auto ? "bg-teal text-black shadow-[0_0_10px_#34f0c0]" : "bg-black/60 text-suave"}`}
            onPointerDown={(e) => { e.preventDefault(); setAuto((v) => { ent.current.auto = !v; return !v; }); }}>AUTO {auto ? "ON" : "OFF"}</button>
          {btn(auto ? <span>Atacar<br /><span className="text-[10px]">automático</span></span> : "Atacar", `w-24 h-24 text-lg ${hud.fol < 6 ? "bg-[#ffb347]" : "bg-teal"}`, () => { ent.current.atk = true; }, () => { ent.current.atk = false; })}
        </div>
      </div>

      {painel && (
        <div className="absolute inset-0 z-20 bg-black/50 grid place-items-center p-2" onPointerDown={(e) => e.stopPropagation()}>
          <div className="bg-painel border border-borda rounded-2xl p-3 w-full max-w-3xl max-h-full overflow-auto touch-auto select-text">
            {painel === "bolsa" ? <Bolsa onFechar={() => setPainel(null)} onMostrar={mostrarItem} />
              : painel === "mapas" ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between"><div className="font-bold text-lg">🗺️ Viajar para outro mapa</div><button className="btn btn-ghost !min-h-0 !py-1.5" onClick={() => setPainel(null)}>Fechar</button></div>
                  <p className="text-xs text-suave">Cada mapa é uma camada mais difícil, com bichos mais fortes e itens de nível maior. Você chega na zona segura do mapa. Para viajar, fique 5 segundos sem lutar.</p>
                  <div className="flex flex-col gap-2">
                    {(mundo.current?.mapas ?? []).map((m) => {
                      const aberto = hud.r >= m.req, aqui = hud.mp === m.id;
                      const bichos = Object.values(mundo.current?.mons ?? {}).filter((b) => m.zonas.some(([, z]) => z === b.zona));
                      const tiers = bichos.map((b) => b.tier ?? b.zona);
                      return (
                        <div key={m.id} className={`rounded-xl px-3 py-2.5 flex items-center gap-3 border ${aqui ? "border-teal bg-teal/10" : "border-borda bg-painel2"} ${aberto ? "" : "opacity-60"}`}>
                          <div className="flex-1 min-w-0">
                            <div className="font-bold">{aberto ? "" : "🔒 "}{m.nome} {aqui && <span className="text-teal text-xs">· você está aqui</span>}</div>
                            <div className="text-xs text-suave">{m.descricao}</div>
                            <div className="text-[11px] mono mt-0.5">{m.req ? `Abre com ${m.req} resets` : "Livre"} · itens nível {Math.min(...tiers)}{Math.max(...tiers) > Math.min(...tiers) ? `–${Math.max(...tiers)}` : ""}</div>
                          </div>
                          <button className="btn !min-h-0 !py-2 text-xs whitespace-nowrap" disabled={!aberto || aqui}
                            onClick={() => { mandar({ t: "mapa", id: m.id }); setPainel(null); }}>
                            {aqui ? "Aqui" : aberto ? "Viajar" : `Faltam ${m.req - hud.r}`}
                          </button>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ) : painel === "grupo" ? (
                <div className="flex flex-col gap-3">
                  <div className="flex items-center justify-between"><div className="font-bold text-lg">👥 Grupo (party)</div><button className="btn btn-ghost !min-h-0 !py-1.5" onClick={() => setPainel(null)}>Fechar</button></div>
                  <p className="text-xs text-suave">Até 5 pessoas. Quando alguém do grupo mata um bicho, todos que estão perto ganham os pontos de abate (+15% por membro). Grupo não se ataca e pode pegar os itens uns dos outros.</p>
                  {grupo.length > 0 ? (
                    <div className="flex flex-col gap-1.5">
                      {grupo.map((m) => (
                        <div key={m.id} className="bg-painel2 rounded-xl px-3 py-2 flex items-center gap-2 text-sm">
                          <b className="flex-1">{m.l ? "👑 " : ""}{m.n} <span className="text-suave text-xs mono">Nv {m.nv} · {m.r} resets</span></b>
                          {grupo.find((x) => x.l)?.n === meuNome && m.n !== meuNome && <button className="text-magenta text-xs" onClick={() => party("expulsar", m.id)}>remover</button>}
                        </div>
                      ))}
                      <button className="btn btn-ghost" onClick={() => party("sair")}>Sair do grupo</button>
                    </div>
                  ) : <p className="text-sm">Você não está em grupo.</p>}
                  <div className="rotulo">Jogadores por perto (convidar para o grupo ou trocar itens)</div>
                  <div className="flex flex-col gap-1.5">
                    {perto.map((o) => (
                      <div key={o.id} className="bg-painel2 rounded-xl px-3 py-2 flex items-center gap-2 text-sm">
                        <span className="flex-1">{o.n} <span className="text-suave text-xs mono">Nv {o.nv} · {o.r} resets</span></span>
                        <button className="btn btn-ghost !min-h-0 !py-1.5 text-xs" onClick={() => { trocaAcao("pedir", { alvo: o.id }); setPainel(null); }}>Trocar</button>
                        <button className="btn !min-h-0 !py-1.5 text-xs" onClick={() => party("convidar", o.id)}>Convidar</button>
                      </div>
                    ))}
                    {perto.length === 0 && <p className="text-xs text-suave">Ninguém por perto agora.</p>}
                  </div>
                  <div className="flex gap-2">
                    <input className="campo" placeholder="ou digite o nome (online)" value={nomeConvite} onChange={(e) => setNomeConvite(e.target.value)} />
                    <button className="btn" onClick={() => { if (nomeConvite.trim()) { party("convidar", nomeConvite.trim()); setNomeConvite(""); } }}>Convidar</button>
                  </div>
                </div>
              ) : <NpcPainel npc={painel} onFechar={() => setPainel(null)} />}
          </div>
        </div>
      )}
    </div>
  );
}

function barra(g: CanvasRenderingContext2D, x: number, y: number, w: number, f: number, cor: string) {
  g.fillStyle = "rgba(0,0,0,.6)"; g.fillRect(x - w / 2, y, w, 5);
  g.fillStyle = cor; g.fillRect(x - w / 2, y, w * Math.max(0, Math.min(1, f)), 5);
}
