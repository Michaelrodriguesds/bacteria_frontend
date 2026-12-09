import { useEffect, useState } from "react";
import { api } from "../lib/api";

interface Guia {
  classes: { codigo: string; nome: string; papel: string; mu: string; req_resets: number; forma: string; descricao: string; skill: string; base: Record<string, number> }[];
  zonas: { zona: number; mapa?: string; req?: number; bichos: { nome: string; hp: number; dano: number; defesa: number; pontos: number; nutrientes: number; chefe: boolean }[] }[];
  itens: { tipo: string; estilo: string | null; nomes: string[]; req: number[] }[];
  excelentes: { ofensivas: string[]; defensivas: string[] };
  consumiveis: { codigo: string; nome: string; tipo: string; descricao: string }[];
  caos: { codigo: string; nome: string; pede: string }[];
  npcs: { codigo: string; nome: string; icone: string; fala: string }[];
  cores_dano: { tipo: string; cor: string }[];
  eventos: { nome: string; descricao: string; horas: string[]; duracao: number }[];
  poder: string;
}
interface Reset { passos: string[]; tabela: { resets: string; abate: number; custo: number; pontos: number }[] }

const TIPO: Record<string, string> = { arma: "Arma", armadura: "Parede celular (armadura)", escudo: "Cápsula (escudo)", pendente: "Plasmídeo (colar)", anel: "Pili (anel)", asas: "Flagelo (asas)" };
const ESTILO: Record<string, string> = { corpo: "corpo a corpo", magia: "magia", distancia: "à distância" };

export default function Guia() {
  const [g, setG] = useState<Guia | null>(null); const [r, setR] = useState<Reset | null>(null);
  useEffect(() => { api<Guia>("/guia").then(setG).catch(() => {}); api<Reset>("/como-resetar").then(setR).catch(() => {}); }, []);
  if (!g) return <p className="text-suave">Carregando o guia…</p>;
  const sec = "card flex flex-col gap-3 min-w-0";
  return (
    <div className="grid gap-5 [&>*]:min-w-0">
      <h1 className="text-3xl font-bold">Guia do jogo</h1>
      <nav className="flex flex-wrap gap-2 text-sm">
        {["Como resetar", "Classes", "Mapas e bichos", "Itens", "Enzimas e poções", "Máquina do Caos", "NPCs", "Fôlego e automático", "Grupo (party)", "Mascotes", "Moedas", "Cores do dano", "Eventos", "Controles"].map((s) =>
          <a key={s} href={`#${s}`} className="bg-painel2 rounded-full px-3 py-1">{s}</a>)}
      </nav>

      <section id="Como resetar" className={sec}>
        <h2 className="text-xl font-bold">Como resetar</h2>
        <ol className="list-decimal pl-5 flex flex-col gap-1.5 text-[#cfe6e2]">{r?.passos.map((p) => <li key={p}>{p}</li>)}</ol>
        <table className="w-full text-sm mono"><thead className="text-suave text-left"><tr><th>Resets</th><th>Abate</th><th>Custo</th><th>Bônus</th></tr></thead>
          <tbody>{r?.tabela.map((t) => <tr key={t.resets} className="border-t border-borda"><td className="py-1.5">{t.resets}</td><td>{t.abate}+</td><td>{t.custo}</td><td className="text-teal">+{t.pontos}</td></tr>)}</tbody></table>
        <p className="text-xs text-suave">{g.poder}</p>
      </section>

      <section id="Classes" className={sec}>
        <h2 className="text-xl font-bold">Classes</h2>
        <div className="grid md:grid-cols-3 gap-3">
          {g.classes.map((c) => (
            <div key={c.codigo} className="bg-painel2 rounded-xl p-3">
              <div className="flex justify-between items-baseline"><b className="text-lg">{c.nome}</b><span className="text-xs text-ambar">{c.req_resets ? `${c.req_resets} resets` : "Inicial"}</span></div>
              <div className="text-xs text-suave">{c.papel} · equivale ao {c.mu}</div>
              <p className="text-sm mt-1.5">{c.descricao}</p>
              <div className="text-xs mt-1.5"><b>Formato:</b> {c.forma}</div>
              <div className="text-xs"><b>Habilidade:</b> {c.skill}</div>
              <div className="text-xs mono text-suave mt-1">Base: For {c.base.forca} · Agi {c.base.agilidade} · Ene {c.base.energia} · Vida {c.base.vida}</div>
            </div>
          ))}
        </div>
      </section>

      <section id="Mapas e bichos" className={sec}>
        <h2 className="text-xl font-bold">Mapas e bichos</h2>
        <p className="text-sm text-[#cfe6e2]">São 4 mapas, cada um uma camada mais difícil: <b>Placa de Petri</b> (livre, 5 anéis), <b>Intestino</b> (10 resets), <b>Pulmão Infectado</b> (20 resets) e <b>UTI</b> (30 resets). Todos têm a zona segura no centro, com os NPCs. Viaje pelo botão 🗺️ dentro do jogo (precisa ficar 5 s sem lutar). Nos mapas novos caem itens nível 5 a 8, que a Ferreira não vende.</p>
        <div className="overflow-x-auto -mx-1"><table className="w-full text-xs sm:text-sm mono whitespace-nowrap"><thead className="text-suave text-left"><tr><th>Zona</th><th>Bicho</th><th>Vida</th><th>Dano</th><th>Defesa</th><th>Abate</th><th>Nutrientes</th></tr></thead>
          <tbody>{g.zonas.flatMap((z) => z.bichos.map((b) => <tr key={b.nome} className="border-t border-borda"><td className="py-1.5">{z.zona}{z.mapa && z.req ? ` · ${z.mapa}` : ""}</td><td className={b.chefe ? "text-magenta font-bold" : ""}>{b.nome}{b.chefe ? " (chefe)" : ""}</td><td>{b.hp}</td><td>{b.dano}</td><td>{b.defesa}</td><td>{b.pontos}</td><td>{b.nutrientes}</td></tr>))}</tbody></table></div>
      </section>

      <section id="Itens" className={sec}>
        <h2 className="text-xl font-bold">Itens</h2>
        <p className="text-sm text-[#cfe6e2]">Os itens caem dos bichos (passe por cima para pegar). Nos primeiros 10 segundos só quem matou pode pegar. Itens <b style={{ color: "#3dffb0" }}>Mutantes</b> (os "Excellent" do MU) têm nome verde, base mais forte e opções especiais.</p>
        <div className="grid md:grid-cols-2 gap-2 text-sm">
          {g.itens.map((i) => (
            <div key={i.tipo + (i.estilo ?? "")} className="bg-painel2 rounded-xl p-2.5">
              <b>{TIPO[i.tipo]}{i.estilo ? ` — ${ESTILO[i.estilo]}` : ""}</b>
              <div className="text-xs text-suave">{i.nomes.map((n, k) => `${n} (poder ${i.req[k]})`).join(" · ")}</div>
            </div>
          ))}
        </div>
        <div className="grid md:grid-cols-2 gap-2 text-sm">
          <div className="bg-painel2 rounded-xl p-2.5"><b>Opções Mutantes de ataque</b> (toxina, plasmídeo)<ul className="text-xs mt-1" style={{ color: "#3dffb0" }}>{g.excelentes.ofensivas.map((x) => <li key={x}>{x}</li>)}</ul></div>
          <div className="bg-painel2 rounded-xl p-2.5"><b>Opções Mutantes de defesa</b> (parede, cápsula, pili)<ul className="text-xs mt-1" style={{ color: "#3dffb0" }}>{g.excelentes.defensivas.map((x) => <li key={x}>{x}</li>)}</ul></div>
        </div>
      </section>

      <section id="Enzimas e poções" className={sec}>
        <h2 className="text-xl font-bold">Enzimas e poções</h2>
        <div className="grid md:grid-cols-2 gap-2 text-sm">{g.consumiveis.map((c) => <div key={c.codigo} className="bg-painel2 rounded-xl p-2.5"><b>{c.nome}</b><div className="text-xs text-suave">{c.descricao}</div></div>)}</div>
        <p className="text-xs text-suave">As enzimas só caem dos bichos e das missões — nunca são vendidas por dinheiro.</p>
      </section>

      <section id="Máquina do Caos" className={sec}>
        <h2 className="text-xl font-bold">Máquina do Caos</h2>
        <div className="flex flex-col gap-2 text-sm">{g.caos.map((c) => <div key={c.codigo} className="bg-painel2 rounded-xl p-2.5"><b>{c.nome}</b><div className="text-xs text-suave">{c.pede}</div></div>)}</div>
      </section>

      <section id="NPCs" className={sec}>
        <h2 className="text-xl font-bold">NPCs (na zona segura)</h2>
        <div className="grid md:grid-cols-2 gap-2 text-sm">{g.npcs.map((n) => <div key={n.codigo} className="bg-painel2 rounded-xl p-2.5"><b>{n.icone} {n.nome}</b><div className="text-xs text-suave italic">“{n.fala}”</div></div>)}</div>
      </section>

      <section id="Fôlego e automático" className={sec}>
        <h2 className="text-xl font-bold">Fôlego e automático</h2>
        <p className="text-sm text-[#cfe6e2]">Cada ataque, habilidade e frasco jogado gasta fôlego (barra verde). Atacando sem parar, ele acaba em uns 10 segundos e sua bactéria fica <b>cansada</b> até descansar. Parado (sem atacar) por menos de 1 segundo, o fôlego volta rápido.</p>
        <p className="text-sm text-[#cfe6e2]">O botão <b>AUTO</b> em cima de Atacar faz o personagem atacar sozinho quando tem inimigo no alcance. O AUTO da Habilidade usa a habilidade sozinho quando vale a pena (cura só quando alguém está machucado, por exemplo).</p>
      </section>

      <section id="Grupo (party)" className={sec}>
        <h2 className="text-xl font-bold">Grupo (party)</h2>
        <p className="text-sm text-[#cfe6e2]">Toque em 👥 Grupo no jogo e convide quem está por perto (até 5). Quando alguém do grupo mata um bicho, todos que estão perto ganham os pontos de abate, com +15% de bônus por membro extra — um jogador forte ajuda o mais fraco a subir de nível rápido. Os nutrientes ficam com quem matou. O grupo não se ataca e pode pegar os itens uns dos outros.</p>
      </section>

      <section id="Mascotes" className={sec}>
        <h2 className="text-xl font-bold">Mascotes</h2>
        <p className="text-sm text-[#cfe6e2]">Os "pets" do MU, em versão bacteriófago. Ficam rodando em volta de você e vão no espaço "Mascote" da bolsa. O Mercador vende por nutrientes:</p>
        <ul className="text-sm text-[#cfe6e2] list-disc pl-5">
          <li><b>Fago Guardião</b> (3.000): vida +50 e absorve 20% do dano — como o Anjo Guardião.</li>
          <li><b>Fago Sombrio</b> (5.000): dano +20% — como o Imp.</li>
          <li><b>Fago Veloz</b> (2.500): velocidade +40 e defesa +15 — como a Uniria.</li>
        </ul>
        <p className="text-sm text-[#cfe6e2]"><b>Seta nos itens:</b> ao tocar num item, ele mostra ▲ (melhor), ▼ (pior), = (igual) ou 🚫 (ainda não pode usar), comparando com o que você tem equipado, e lista as diferenças em dano, defesa, vida etc.</p>
      </section>

      <section id="Moedas" className={sec}>
        <h2 className="text-xl font-bold">Moedas</h2>
        <p className="text-sm text-[#cfe6e2]"><b>Nutrientes</b> (moeda do jogo): caem dos bichos e compram poções, frascos e itens normais nos NPCs; pagam o reset e as combinações.</p>
        <p className="text-sm text-[#cfe6e2]"><b>Créditos</b> (moeda da loja): comprados com dinheiro de verdade, pedindo na Loja e falando com o dono do jogo. Compram itens Full, flagelos raros, VIP e visuais. Os bichos e o chefe dropam coisas boas, mas nunca tão boas quanto os itens Full da loja.</p>
      </section>

      <section id="Cores do dano" className={sec}>
        <h2 className="text-xl font-bold">Cores do dano</h2>
        <div className="flex flex-wrap gap-2">{g.cores_dano.map((c) => <span key={c.tipo} className="bg-black/60 rounded-full px-3 py-1 text-sm font-bold" style={{ color: c.cor }}>{c.tipo}</span>)}</div>
      </section>

      <section id="Eventos" className={sec}>
        <h2 className="text-xl font-bold">Eventos</h2>
        {g.eventos.map((e) => <div key={e.nome} className="bg-painel2 rounded-xl p-2.5 text-sm"><b>{e.nome}</b> — {e.horas.join(", ")} ({e.duracao} min)<div className="text-xs text-suave">{e.descricao}</div></div>)}
      </section>

      <section id="Controles" className={sec}>
        <h2 className="text-xl font-bold">Controles</h2>
        <p className="text-sm text-[#cfe6e2]">Celular (deitado): arraste na metade esquerda para mover; botões à direita: Atacar, Habilidade e Poção; 🎒 Bolsa e "Falar com" no canto esquerdo. O ataque mira sozinho no inimigo mais perto.</p>
        <p className="text-sm text-[#cfe6e2]">PC: WASD/setas move · Espaço ou J ataca · R liga/desliga AUTO · K habilidade · Q poção · 1/2/3 frascos (veneno, gelo, proteção) · I bolsa · G grupo · E fala com NPC · Esc fecha janelas.</p>
      </section>
    </div>
  );
}
