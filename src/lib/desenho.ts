// Desenhos das bactérias no canvas (tudo em coordenadas do mundo).
// Formatos baseados nas morfologias reais: cocos (em par, corrente, tétrade/sarcina, cacho),
// bacilos (sozinhos, em corrente, em clava/V), espirilos, vibriões (vírgula) e espiroquetas (mola fina).

type G = CanvasRenderingContext2D;

export const CORES_DANO: Record<string, string> = {
  normal: "#ffffff", crit: "#7fd4ff", exc: "#3dffb0", magia: "#5b8cff",
  veneno: "#a6ff3c", reflexo: "#c77dff", cura: "#ff8fc8", recebido: "#ff4f5e",
};
export const CORES_CHAO: Record<string, string> = { exc: "#3dffb0", asas: "#ffd84a", item: "#e6f6f3", enz: "#ffe066", pocao: "#ff8fc8" };

const CORES_MON: Record<number, [string, string]> = {
  1: ["#ff9cc6", "#b8457a"], 2: ["#d79cff", "#7a3fae"],
  3: ["#ffd36a", "#a8741c"], 4: ["#7ff0c8", "#1f8a66"],
  5: ["#ff6a5a", "#8f2420"], 6: ["#c9c76a", "#6b6a1c"],
  7: ["#c8e05a", "#5f7a16"], 8: ["#7fb4ff", "#264f9a"],
  9: ["#a98bff", "#4b2fa8"], 10: ["#b8fff4", "#2f8f86"],
  11: ["#ff3d7f", "#5a0626"],
  // mapas novos
  12: ["#ffb36b", "#8a4a12"], 13: ["#ff7a7a", "#8a1f2a"],
  14: ["#ff5c8a", "#7a1036"], 15: ["#8fd0ff", "#1d5a8f"],
  16: ["#ffd23f", "#8a5a00"], 17: ["#c6f26a", "#4a6e10"],
  18: ["#b46bff", "#2a0a52"],
};

function grad(g: G, r: number, claro: string, escuro: string) {
  const gr = g.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r * 1.1);
  gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.18, claro); gr.addColorStop(1, escuro);
  return gr;
}

function flagelo(g: G, x: number, y: number, ang: number, comp: number, t: number, fase: number, cor: string, larg = 2) {
  g.save(); g.translate(x, y); g.rotate(ang);
  g.beginPath(); g.moveTo(0, 0);
  for (let i = 1; i <= 12; i++) {
    const px = (comp * i) / 12;
    g.lineTo(px, Math.sin(i * 0.9 - t * 12 + fase) * comp * 0.09 * (i / 12 + 0.3));
  }
  g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.stroke(); g.restore();
}

// Versões leves (sem degradê): no celular, criar degradês para cada bolinha a cada quadro pesa muito.
function coco(g: G, x: number, y: number, r: number, claro: string, escuro: string) {
  g.beginPath(); g.arc(x, y, r, 0, 7); g.fillStyle = claro; g.fill();
  g.lineWidth = Math.max(1.2, r * 0.12); g.strokeStyle = escuro; g.stroke();
  g.beginPath(); g.arc(x - r * 0.32, y - r * 0.32, r * 0.3, 0, 7); g.fillStyle = "rgba(255,255,255,.45)"; g.fill();
}

function bastao(g: G, x: number, y: number, L: number, W: number, claro: string, escuro: string, quadrado = false) {
  g.save(); g.translate(x, y);
  g.beginPath(); g.roundRect(-L / 2, -W / 2, L, W, quadrado ? W * 0.12 : W / 2);
  g.fillStyle = claro; g.fill();
  g.lineWidth = Math.max(1.5, W * 0.1); g.strokeStyle = escuro; g.stroke();
  g.beginPath(); g.roundRect(-L * 0.38, -W * 0.34, L * 0.5, W * 0.18, W * 0.09); g.fillStyle = "rgba(255,255,255,.4)"; g.fill();
  g.beginPath(); g.moveTo(-L * 0.28, 0);
  for (let i = 0; i <= 6; i++) g.lineTo(-L * 0.28 + (L * 0.56 * i) / 6, Math.sin(i * 1.7) * W * 0.12);
  g.strokeStyle = "rgba(0,0,0,.25)"; g.lineWidth = 1.5; g.stroke();
  g.restore();
}

function sombra(g: G, r: number) {
  g.fillStyle = "rgba(0,0,0,.25)"; g.beginPath(); g.ellipse(4, r * 0.8, r * 0.95, r * 0.3, 0, 0, 7); g.fill();
}

export function desenharMonstro(g: G, k: number, x: number, y: number, r: number, ang: number, t: number, id: number, envenenado = false, congelado = false, dourado = false) {
  const [claro, escuro] = dourado ? ["#ffe066", "#a8780a"] : (CORES_MON[k] ?? CORES_MON[1]);
  g.save(); g.translate(x, y);
  if (dourado) { // brilho dourado pulsando (Invasão Dourada)
    const rr = r * (1.9 + 0.15 * Math.sin(t * 4));
    g.beginPath(); g.arc(0, 0, rr, 0, 7); g.fillStyle = "rgba(255,216,74,.18)"; g.fill();
    g.strokeStyle = "rgba(255,230,120,.8)"; g.lineWidth = 3; g.stroke();
    for (let i = 0; i < 6; i++) {
      const a = t * 1.5 + i * 1.047, d = r * 1.6;
      g.fillStyle = "#fff6c0"; g.beginPath(); g.arc(Math.cos(a) * d, Math.sin(a) * d, 2.5 + Math.sin(t * 6 + i) * 1.2, 0, 7); g.fill();
    }
  }
  sombra(g, r); g.rotate(ang);
  switch (k) {
    case 1: // Diplococo: par de cocos (Neisseria)
      coco(g, -r * 0.42, 0, r * 0.6, claro, escuro); coco(g, r * 0.42, 0, r * 0.6, claro, escuro); break;
    case 2: { // Estreptococo: corrente de contas
      for (let i = 0; i < 5; i++) {
        const px = (i - 2) * r * 0.48, py = Math.sin(i * 1.1 + t * 3 + id) * r * 0.22;
        coco(g, px, py, r * 0.28, claro, escuro);
      }
      break;
    }
    case 3: { // Bacilo com flagelos ao redor (peritríquio, como E. coli)
      const L = r * 2.1, W = r * 1.0;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        flagelo(g, Math.cos(a) * L * 0.45, Math.sin(a) * W * 0.45, a, r * 0.9, t, i, escuro, 1.4);
      }
      bastao(g, 0, 0, L, W, claro, escuro); break;
    }
    case 4: { // Sarcina: pacote cúbico de 8 cocos
      const s = r * 0.32;
      for (const [dx, dy, esc] of [[-0.3, -0.3, 1], [0.3, -0.3, 1], [-0.3, 0.3, 1], [0.3, 0.3, 1]] as const) {
        coco(g, (dx + 0.18) * r * 1.3, (dy - 0.18) * r * 1.3, s, escuro, "#0e3a2b"); void esc;
      }
      for (const [dx, dy] of [[-0.3, -0.3], [0.3, -0.3], [-0.3, 0.3], [0.3, 0.3]]) coco(g, dx * r * 1.3, dy * r * 1.3, s, claro, escuro);
      break;
    }
    case 5: { // Espirilo: hélice rígida com tufos de flagelo
      const traco = (larg: number, cor: string) => {
        g.beginPath();
        for (let i = 0; i <= 30; i++) {
          const px = -r * 1.25 + (r * 2.5 * i) / 30;
          const py = Math.sin((px / r) * Math.PI * 1.4 + t * 5 + id) * r * 0.38;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.stroke();
      };
      flagelo(g, -r * 1.25, 0, Math.PI, r * 0.8, t, id, escuro, 1.5);
      flagelo(g, r * 1.25, 0, 0, r * 0.8, t, id + 2, escuro, 1.5);
      traco(r * 0.55, escuro); traco(r * 0.4, claro); traco(r * 0.12, "rgba(255,255,255,.55)"); break;
    }
    case 6: { // Corinebactéria: bastões em clava arrumados em V ("letras chinesas")
      const clava = (a: number, ox: number) => {
        g.save(); g.translate(ox, 0); g.rotate(a);
        g.beginPath(); g.moveTo(-r * 0.7, -r * 0.16); g.quadraticCurveTo(r * 0.2, -r * 0.2, r * 0.6, -r * 0.3);
        g.arc(r * 0.6, 0, r * 0.3, -Math.PI / 2, Math.PI / 2); g.quadraticCurveTo(r * 0.2, r * 0.2, -r * 0.7, r * 0.16);
        g.arc(-r * 0.7, 0, r * 0.16, Math.PI / 2, -Math.PI / 2);
        g.fillStyle = grad(g, r * 0.7, claro, escuro); g.fill(); g.lineWidth = 2; g.strokeStyle = escuro; g.stroke();
        g.fillStyle = "rgba(60,40,0,.5)"; g.beginPath(); g.arc(r * 0.6, 0, r * 0.1, 0, 7); g.fill(); g.restore();
      };
      clava(-0.55, -r * 0.2); clava(0.55, -r * 0.2); clava(Math.PI - 0.2, r * 0.5); break;
    }
    case 7: { // Estafilococo selvagem: cacho de uva
      const pulso = 1 + 0.04 * Math.sin(t * 3 + id);
      const pos: [number, number][] = [[0, 0]];
      for (let i = 0; i < 6; i++) pos.push([Math.cos(i * 1.047 + id) * r * 0.58, Math.sin(i * 1.047 + id) * r * 0.58]);
      pos.push([r * 0.95, r * 0.2], [-r * 0.5, -r * 0.92], [-r * 0.85, r * 0.55]);
      for (const [px, py] of pos.slice().reverse()) coco(g, px * pulso, py * pulso, r * 0.36, claro, escuro);
      break;
    }
    case 8: { // Estreptobacilo: bastões em fila
      for (let i = 0; i < 4; i++) {
        g.save(); g.translate((i - 1.5) * r * 0.62, Math.sin(i + t * 4 + id) * r * 0.12); g.rotate(Math.sin(i * 2 + t * 2) * 0.12);
        bastao(g, 0, 0, r * 0.62, r * 0.42, claro, escuro); g.restore();
      }
      break;
    }
    case 9: { // Vibrião: vírgula com flagelo polar
      flagelo(g, -r * 0.95, r * 0.15, Math.PI + 0.2, r * 1.9, t, id, escuro, 2.5);
      const corpo = (larg: number, cor: string) => {
        g.beginPath(); g.moveTo(-r * 0.95, r * 0.15); g.quadraticCurveTo(0, -r * 0.95, r * 0.85, r * 0.1);
        g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.stroke();
      };
      corpo(r * 0.78, escuro); corpo(r * 0.6, claro); corpo(r * 0.14, "rgba(255,255,255,.5)"); break;
    }
    case 10: { // Espiroqueta: mola longa, fina e flexível (Treponema)
      const traco = (larg: number, cor: string) => {
        g.beginPath();
        for (let i = 0; i <= 60; i++) {
          const px = -r * 1.6 + (r * 3.2 * i) / 60;
          const curva = Math.sin(px / r * 0.8 + t * 2 + id) * r * 0.35;
          const py = curva + Math.sin((px / r) * Math.PI * 4 + t * 10) * r * 0.16;
          if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
        }
        g.strokeStyle = cor; g.lineWidth = larg; g.lineCap = "round"; g.stroke();
      };
      traco(r * 0.26, escuro); traco(r * 0.16, claro); break;
    }
    case 12: { // E. coli: bacilo gordinho cheio de fímbrias curtas + flagelos
      const L = r * 2.0, W = r * 1.15;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        flagelo(g, Math.cos(a) * L * 0.45, Math.sin(a) * W * 0.45, a, r * 1.1, t, i + id, escuro, 1.6);
      }
      g.strokeStyle = escuro; g.lineWidth = 1.4;
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2, px = Math.cos(a) * L * 0.5, py = Math.sin(a) * W * 0.5;
        g.beginPath(); g.moveTo(px, py); g.lineTo(px * 1.16, py * 1.25); g.stroke();
      }
      bastao(g, 0, 0, L, W, claro, escuro); break;
    }
    case 13: { // Salmonela: bacilo longo com flagelos compridos e ondulados
      const L = r * 2.3, W = r * 0.9;
      for (let i = 0; i < 8; i++) {
        const lado = i < 4 ? -1 : 1, a = lado * (Math.PI / 2) + (i % 4 - 1.5) * 0.35;
        flagelo(g, ((i % 4) - 1.5) * L * 0.25, lado * W * 0.4, a, r * 1.6, t, i * 2 + id, escuro, 1.8);
      }
      bastao(g, 0, 0, L, W, claro, escuro); break;
    }
    case 14: { // Bacilo de Koch: bastões finos e cerosos grudados em "corda"
      for (let i = 0; i < 4; i++) {
        g.save(); g.translate(Math.sin(i * 1.7 + t * 1.5 + id) * r * 0.1, (i - 1.5) * r * 0.36); g.rotate(0.08 * (i - 1.5));
        bastao(g, (i % 2) * r * 0.3, 0, r * 2.0, r * 0.3, claro, escuro);
        for (let k = 0; k < 4; k++) { g.fillStyle = "rgba(90,0,30,.45)"; g.beginPath(); g.arc(-r * 0.6 + k * r * 0.45 + (i % 2) * r * 0.3, 0, r * 0.07, 0, 7); g.fill(); }
        g.restore();
      }
      break;
    }
    case 15: { // Pneumococo: par de cocos em lança dentro de uma cápsula grossa
      g.beginPath(); g.ellipse(0, 0, r * 1.25, r * 0.85, 0, 0, 7);
      g.fillStyle = "rgba(180,230,255,.22)"; g.fill(); g.strokeStyle = "rgba(200,240,255,.7)"; g.lineWidth = 2; g.setLineDash([6, 5]); g.stroke(); g.setLineDash([]);
      const lanca = (sx: number) => {
        g.beginPath(); g.moveTo(sx * r * 0.95, 0);
        g.quadraticCurveTo(sx * r * 0.45, -r * 0.62, sx * r * 0.05, 0);
        g.quadraticCurveTo(sx * r * 0.45, r * 0.62, sx * r * 0.95, 0);
        g.fillStyle = claro; g.fill(); g.strokeStyle = escuro; g.lineWidth = 2.5; g.stroke();
      };
      lanca(-1); lanca(1); break;
    }
    case 16: { // MRSA: cacho dourado com anel de "resistência" girando
      g.strokeStyle = "rgba(255,210,63,.55)"; g.lineWidth = 3;
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2 - t * 1.2;
        g.beginPath(); g.arc(0, 0, r * 1.25, a, a + 0.32); g.stroke();
      }
      const pos: [number, number][] = [[0, 0]];
      for (let i = 0; i < 7; i++) pos.push([Math.cos(i * 0.9 + id) * r * 0.62, Math.sin(i * 0.9 + id) * r * 0.62]);
      for (const [px, py] of pos.slice().reverse()) coco(g, px, py, r * 0.38, claro, escuro);
      break;
    }
    case 17: { // Acinetobacter: cocobacilos curtos em pares, dando "trancos"
      const tranco = Math.sin(t * 9 + id) > 0.7 ? r * 0.08 : 0;
      for (const [dx, dy, a] of [[-0.45, -0.3, 0.3], [0.45, -0.3, -0.3], [-0.2, 0.42, -0.2], [0.55, 0.42, 0.25]] as const) {
        g.save(); g.translate(dx * r + tranco, dy * r); g.rotate(a);
        bastao(g, -r * 0.2, 0, r * 0.5, r * 0.42, claro, escuro); bastao(g, r * 0.22, 0, r * 0.5, r * 0.42, claro, escuro);
        g.restore();
      }
      break;
    }
    default: { // 11 Superbactéria e 18 Superbactéria KPC (chefes)
      if (k === 18) { // KPC: cápsula extra brilhando (resiste a quase todo remédio)
        g.beginPath(); g.arc(0, 0, r * (1.6 + 0.06 * Math.sin(t * 3)), 0, 7);
        g.strokeStyle = "rgba(127,255,212,.45)"; g.lineWidth = 5; g.setLineDash([14, 8]); g.stroke(); g.setLineDash([]);
      }
      const n = 28;
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + t * 0.3;
        const c = r * (1.15 + 0.12 * Math.sin(t * 4 + i * 1.3));
        g.beginPath(); g.moveTo(Math.cos(a) * r * 0.9, Math.sin(a) * r * 0.9); g.lineTo(Math.cos(a) * c, Math.sin(a) * c);
        g.strokeStyle = escuro; g.lineWidth = 4; g.lineCap = "round"; g.stroke();
      }
      g.beginPath(); g.arc(0, 0, r * (1.35 + 0.05 * Math.sin(t * 2)), 0, 7);
      g.strokeStyle = "rgba(255,61,127,.35)"; g.lineWidth = 6; g.stroke();
      g.beginPath(); g.arc(0, 0, r, 0, 7); g.fillStyle = grad(g, r, claro, escuro); g.fill();
      g.lineWidth = 5; g.strokeStyle = "#2a0010"; g.stroke();
      for (let i = 0; i < 5; i++) {
        const a = i * 1.3 + t * 0.5;
        g.beginPath(); g.arc(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.16, 0, 7);
        g.fillStyle = "rgba(60,0,20,.55)"; g.fill();
      }
    }
  }
  if (congelado) { // bloco de gelo por cima
    g.rotate(-ang);
    g.beginPath(); g.roundRect(-r * 1.3, -r * 1.1, r * 2.6, r * 2.2, r * 0.3);
    g.fillStyle = "rgba(159,232,255,.35)"; g.fill(); g.strokeStyle = "rgba(220,250,255,.9)"; g.lineWidth = 2; g.stroke();
    g.rotate(ang);
  }
  if (envenenado) {
    for (let i = 0; i < 3; i++) {
      const fy = ((t * 30 + i * 13) % 30) - r;
      g.fillStyle = "rgba(166,255,60,.75)"; g.beginPath(); g.arc((i - 1) * r * 0.5, fy, 3, 0, 7); g.fill();
    }
  }
  g.restore();
}

// ───────── jogador ─────────
export function estagio(resets: number) {
  return {
    raio: 19 + Math.min(8, resets * 0.4),
    flagelos: Math.min(3, resets),
    capsula: resets >= 5,
    corEspecial: resets >= 20 ? "rosa" : resets >= 10 ? "ouro" : null,
    pili: resets >= 15,
    aura: resets >= 20,
  };
}

function coresJogador(resets: number, eu: boolean, visual: string): [string, string, string | null] {
  if (visual === "neon") return ["#7ff8ff", "#0a6f8f", "rgba(77,243,255,.45)"];
  if (visual === "fogo") return ["#ffb15a", "#a8320a", "rgba(255,120,40,.45)"];
  if (visual === "sombra") return ["#7a5aa8", "#1c0f2e", "rgba(199,125,255,.5)"];
  const e = estagio(resets);
  if (e.corEspecial === "rosa") return ["#ff8fe0", "#8a1f6e", null];
  if (e.corEspecial === "ouro") return ["#ffe27a", "#9a6a00", null];
  return eu ? ["#5dfbd4", "#0b7a63", null] : ["#7fdcff", "#1f5f96", null];
}

function corpoClasse(g: G, classe: string, r: number, claro: string, escuro: string, t: number) {
  switch (classe) {
    case "clostridium": // bastão com esporo terminal (baqueta)
      bastao(g, r * 0.15, 0, r * 2.0, r * 0.85, claro, escuro);
      g.beginPath(); g.arc(-r * 0.95, 0, r * 0.55, 0, 7);
      g.fillStyle = grad(g, r * 0.55, "#ffffff", claro); g.fill(); g.lineWidth = 2.5; g.strokeStyle = escuro; g.stroke(); break;
    case "lactobacillus": // bastões longos em corrente
      g.save(); g.rotate(-0.08); bastao(g, -r * 0.62, 0, r * 1.3, r * 0.55, claro, escuro); g.restore();
      g.save(); g.rotate(0.08); bastao(g, r * 0.62, 0, r * 1.3, r * 0.55, claro, escuro); g.restore(); break;
    case "pseudomonas": // bastão com um flagelo polar longo
      flagelo(g, -r * 0.95, 0, Math.PI, r * 2.4, t, 0, escuro, 2.6);
      bastao(g, 0, 0, r * 1.9, r * 0.9, claro, escuro); break;
    case "myxococcus": // bastão fino com corpo de frutificação
      bastao(g, 0, r * 0.2, r * 2.1, r * 0.6, claro, escuro);
      for (let i = 0; i < 5; i++) coco(g, (i - 2) * r * 0.28, -r * 0.35 - Math.abs(i - 2) * -r * 0.08 - r * 0.15, r * 0.22, "#ffd2f4", escuro);
      break;
    case "bacillus": // corrente de bastões quadrados (vagões)
      for (let i = 0; i < 3; i++) bastao(g, (i - 1) * r * 0.82, 0, r * 0.78, r * 0.85, claro, escuro, true);
      break;
    default: { // staphylococcus: cacho de cocos
      const pos: [number, number][] = [[0, 0], [r * 0.55, -r * 0.2], [-r * 0.5, -r * 0.3], [-r * 0.2, r * 0.5], [r * 0.4, r * 0.45], [0, -r * 0.62]];
      for (const [px, py] of pos.slice().reverse()) coco(g, px, py, r * 0.42, claro, escuro);
    }
  }
}

export function desenharJogador(g: G, x: number, y: number, resets: number, eu: boolean, ang: number, t: number,
  classe = "staphylococcus", asas = 0, visual = "", escudo = false, pet = 0) {
  const e = estagio(resets);
  const r = e.raio;
  const [claro, escuro, brilho] = coresJogador(resets, eu, visual);
  g.save(); g.translate(x, y);
  if (e.aura || brilho) {
    const ra = r * (2.1 + 0.15 * Math.sin(t * 3));
    const gr = g.createRadialGradient(0, 0, r, 0, 0, ra);
    const c = brilho ?? "rgba(255,120,220,.35)";
    gr.addColorStop(0, c); gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, ra, 0, 7); g.fill();
  }
  sombra(g, r);
  g.rotate(ang);
  // flagelo equipado = "asas" do MU: longos e brilhantes
  if (asas > 0) {
    const n = asas * 2, corA = ["", "#e6f6f3", "#7fe9ff", "#ffd84a"][asas];
    for (let i = 0; i < n; i++) {
      const desvio = (i - (n - 1) / 2) * 0.32;
      const a = Math.PI + desvio;
      const ox = Math.cos(a) * r * 0.8, oy = Math.sin(a) * r * 0.8, comp = r * (2.4 + asas * 0.4);
      g.globalAlpha *= 0.3; flagelo(g, ox, oy, a, comp, t * 1.3, i * 1.7, corA, 8); g.globalAlpha /= 0.3; // brilho barato
      flagelo(g, ox, oy, a, comp, t * 1.3, i * 1.7, corA, 3);
    }
  }
  for (let i = 0; i < e.flagelos; i++) {
    const a = Math.PI + (i - (e.flagelos - 1) / 2) * 0.45;
    flagelo(g, Math.cos(a) * r * 0.8, Math.sin(a) * r * 0.8, a, r * 1.4, t, i * 1.3, escuro, 1.6);
  }
  if (e.pili) {
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2;
      g.beginPath(); g.moveTo(Math.cos(a) * r * 1.05, Math.sin(a) * r * 0.75); g.lineTo(Math.cos(a) * r * 1.35, Math.sin(a) * r * 1.0);
      g.strokeStyle = escuro; g.lineWidth = 2; g.stroke();
    }
  }
  if (e.capsula) {
    g.beginPath(); g.ellipse(0, 0, r * 1.45, r * 1.15, 0, 0, 7);
    g.fillStyle = "rgba(180,255,240,.10)"; g.fill(); g.strokeStyle = "rgba(180,255,240,.45)"; g.lineWidth = 2; g.stroke();
  }
  corpoClasse(g, classe, r, claro, escuro, t);
  if (eu) { g.beginPath(); g.ellipse(0, 0, r * 1.25, r * 1.0, 0, 0, 7); g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1.5; g.setLineDash([4, 4]); g.stroke(); g.setLineDash([]); }
  if (escudo) { // Biofilme
    g.beginPath();
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * Math.PI * 2 + t; const px = Math.cos(a) * r * 1.7, py = Math.sin(a) * r * 1.7; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
    g.strokeStyle = "rgba(199,125,255,.8)"; g.lineWidth = 3; g.stroke(); g.fillStyle = "rgba(199,125,255,.12)"; g.fill();
  }
  g.restore();
  if (pet) desenharMascote(g, x + Math.cos(t * 1.4) * r * 2.3, y - r * 0.6 + Math.sin(t * 1.4) * r * 1.2, pet, t);
}

/** Mascote: um bacteriófago (vírus que vive com as bactérias) rodando em volta do dono. */
export function desenharMascote(g: G, x: number, y: number, tipo: number, t: number) {
  const cores: Record<number, [string, string]> = { 1: ["#fff3c4", "#c99a2e"], 2: ["#b07cff", "#3a1670"], 3: ["#7ff8ff", "#0a6f8f"] };
  const [claro, escuro] = cores[tipo] ?? cores[1];
  g.save(); g.translate(x, y + Math.sin(t * 5) * 2);
  if (tipo === 1) { g.beginPath(); g.ellipse(0, -15, 8, 3, 0, 0, 7); g.strokeStyle = "#ffe27a"; g.lineWidth = 2; g.stroke(); } // auréola
  // cauda e perninhas
  g.strokeStyle = escuro; g.lineWidth = 2.5; g.beginPath(); g.moveTo(0, 2); g.lineTo(0, 12); g.stroke();
  for (const lado of [-1, 1]) for (const k of [0, 1]) { g.beginPath(); g.moveTo(0, 12); g.lineTo(lado * (5 + k * 3), 18 + Math.sin(t * 8 + k) * 1.5); g.stroke(); }
  // cabeça hexagonal
  g.beginPath();
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2 + Math.PI / 6; const px = Math.cos(a) * 8, py = Math.sin(a) * 8 - 4; if (i) g.lineTo(px, py); else g.moveTo(px, py); }
  g.closePath(); g.fillStyle = claro; g.fill(); g.strokeStyle = escuro; g.lineWidth = 2; g.stroke();
  if (tipo === 2) { g.fillStyle = "#ff3d5e"; g.beginPath(); g.arc(-3, -5, 1.6, 0, 7); g.arc(3, -5, 1.6, 0, 7); g.fill(); } // olhinhos
  if (tipo === 3) { g.strokeStyle = "rgba(127,248,255,.6)"; g.lineWidth = 2; for (let i = 1; i <= 3; i++) { g.beginPath(); g.moveTo(-10 - i * 4, -4 + i * 3); g.lineTo(-14 - i * 6, -4 + i * 3); g.stroke(); } }
  g.restore();
}

// ───────── NPC, chão e efeitos ─────────
export function desenharNpc(g: G, x: number, y: number, icone: string, nome: string, t: number, perto: boolean) {
  g.save(); g.translate(x, y);
  const r = 26;
  sombra(g, r);
  g.beginPath();
  for (let i = 0; i <= 24; i++) { const a = (i / 24) * Math.PI * 2; const rr = r * (1 + 0.06 * Math.sin(a * 5 + t * 2)); if (i) g.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); else g.moveTo(Math.cos(a) * rr, Math.sin(a) * rr); }
  g.fillStyle = grad(g, r, "#ffe9b8", "#9a6a2a"); g.fill(); g.strokeStyle = perto ? "#ffd84a" : "#5a3a10"; g.lineWidth = perto ? 4 : 2.5; g.stroke();
  g.font = "24px sans-serif"; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText(icone, 0, 1); g.textBaseline = "alphabetic";
  g.font = "bold 12px sans-serif"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.8)"; g.strokeText(nome, 0, -r - 10); g.fillStyle = "#ffe9b8"; g.fillText(nome, 0, -r - 10);
  if (perto) { g.fillStyle = "#ffd84a"; g.font = "bold 16px sans-serif"; g.fillText("!", 0, -r - 26 + Math.sin(t * 6) * 3); }
  g.restore();
}

export function desenharChao(g: G, x: number, y: number, cor: string, nome: string, meu: boolean, t: number) {
  const c = CORES_CHAO[cor] ?? "#ffffff";
  g.save(); g.translate(x, y + Math.sin(t * 4 + x) * 2);
  g.globalAlpha = meu ? 1 : 0.45;
  g.beginPath(); g.arc(0, 0, 12, 0, 7); g.fillStyle = c; g.globalAlpha *= 0.25; g.fill(); g.globalAlpha = meu ? 1 : 0.45;
  g.beginPath(); g.moveTo(0, -8); g.lineTo(7, 0); g.lineTo(0, 8); g.lineTo(-7, 0); g.closePath();
  g.fillStyle = c; g.fill();
  g.font = "bold 11px sans-serif"; g.textAlign = "center"; g.lineWidth = 3; g.strokeStyle = "rgba(0,0,0,.85)";
  g.strokeText(nome, 0, -12); g.fillStyle = c; g.fillText(nome, 0, -12);
  g.restore();
}

export interface Efeito { f: string; x: number; y: number; x2?: number; y2?: number; r?: number; a?: number; m?: number; t: number }

export function desenharEfeito(g: G, e: Efeito) {
  const p = Math.min(1, e.t / 0.35), alfa = 1 - p;
  g.save(); g.globalAlpha = alfa;
  if (e.f === "frasco") { // frasco voando em arco
    const cor = e.m ? "#9fe8ff" : "#a6ff3c";
    const px = e.x + (e.x2! - e.x) * p, py = e.y + (e.y2! - e.y) * p - Math.sin(p * Math.PI) * 50;
    g.globalAlpha = 1; g.fillStyle = cor;
    g.beginPath(); g.arc(px, py, 7, 0, 7); g.fill();
    if (p > 0.85) { g.beginPath(); g.arc(e.x2!, e.y2!, 30 * p, 0, 7); g.globalAlpha = 0.4; g.fill(); }
  } else if (e.f === "tiro") {
    const cor = e.m ? "#5b8cff" : "#fff3a8";
    g.strokeStyle = cor; g.lineWidth = e.m ? 5 : 3; g.lineCap = "round";
    g.beginPath(); g.moveTo(e.x, e.y); g.lineTo(e.x2!, e.y2!); g.stroke();
    g.beginPath(); g.arc(e.x2!, e.y2!, 8 + p * 10, 0, 7); g.stroke();
  } else if (e.f === "corte") {
    g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 5; g.lineCap = "round";
    g.beginPath(); g.arc(e.x, e.y, (e.r ?? 70) * (0.6 + p * 0.4), (e.a ?? 0) - 1.0, (e.a ?? 0) + 1.0); g.stroke();
  } else {
    const cor = { area: "#34f0c0", enxame: "#5b8cff", explosao: "#ff9a3c", veneno: "#a6ff3c", cura: "#ff8fc8", escudo: "#c77dff", protecao: "#ffd84a" }[e.f] ?? "#ffffff";
    g.strokeStyle = cor; g.lineWidth = 5; g.fillStyle = cor;
    g.beginPath(); g.arc(e.x, e.y, (e.r ?? 60) * (0.4 + p * 0.6), 0, 7); g.stroke();
    g.globalAlpha = alfa * 0.15; g.fill();
  }
  g.restore();
}


/** Balão de fala do chat em cima do personagem. */
export function desenharBalao(g: G, x: number, y: number, txt: string) {
  g.save();
  g.font = "bold 12px sans-serif";
  const w = Math.min(220, g.measureText(txt).width + 16), h = 22;
  const texto = g.measureText(txt).width + 16 > 220 ? txt.slice(0, 30) + "…" : txt;
  g.fillStyle = "rgba(255,255,255,.92)";
  g.beginPath(); g.roundRect(x - w / 2, y - h, w, h, 8); g.fill();
  g.beginPath(); g.moveTo(x - 5, y); g.lineTo(x + 5, y); g.lineTo(x, y + 6); g.fill();
  g.fillStyle = "#06141a"; g.textAlign = "center"; g.fillText(texto, x, y - 7);
  g.restore();
}
