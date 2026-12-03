import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, setToken, type Personagem } from "../lib/api";
import Bolsa from "../components/Bolsa";
import Missoes from "../components/Missoes";

const ATRS = [
  ["forca", "Força", "Dano de guerreiros e caçadores"],
  ["agilidade", "Agilidade", "Defesa, velocidade de movimento e de ATAQUE, e fôlego"],
  ["energia", "Energia", "Dano de magia (Clostridium) e força da habilidade"],
  ["vida", "Vida", "Pontos de vida, regeneração e fôlego"],
] as const;
type K = (typeof ATRS)[number][0];

export default function Conta() {
  const nav = useNavigate();
  const [p, setP] = useState<Personagem | null>(null);
  const [add, setAdd] = useState<Record<K, number>>({ forca: 0, agilidade: 0, energia: 0, vida: 0 });
  const [msg, setMsg] = useState(""); const [erro, setErro] = useState("");

  const carregar = useCallback(() => {
    api<Personagem>("/personagem").then(setP).catch((e: Error) => {
      if (/sess|conta/i.test(e.message)) { setToken(null); nav("/"); } else setErro(e.message);
    });
  }, [nav]);
  useEffect(carregar, [carregar]);

  if (!p) return <p className="text-suave">{erro || "Carregando…"}</p>;
  const usados = add.forca + add.agilidade + add.energia + add.vida;
  const livres = p.pontos_livres - usados;
  const mexe = (k: K, d: number, passo = 1) => {
    const delta = d > 0 ? Math.min(passo, livres) : -Math.min(passo, add[k]);
    setAdd({ ...add, [k]: add[k] + delta });
  };
  const agir = async (fn: () => Promise<Personagem>, ok: string) => {
    setErro(""); setMsg("");
    try { setP(await fn()); setAdd({ forca: 0, agilidade: 0, energia: 0, vida: 0 }); setMsg(ok); }
    catch (e) { setErro((e as Error).message); }
  };
  const pct = Math.min(100, (p.pontos_abate / p.abate_necessario) * 100);
  const podeResetar = p.pontos_abate >= p.abate_necessario && p.nutrientes >= p.custo_reset;

  return (
    <div className="grid gap-5 md:grid-cols-2">
      <section className="card">
        <div className="rotulo">{p.nome} · {p.classe_info.nome} ({p.classe_info.papel}){p.guilda ? ` · [${p.guilda}]` : ""}{p.vip ? " · VIP" : ""}</div>
        <div className="mt-1 flex items-baseline gap-5">
          <div className="flex items-baseline gap-2"><span className="mono text-5xl font-bold text-teal">{p.resets}</span><span className="text-[#b8d6d2]">resets</span></div>
          <div className="flex items-baseline gap-2"><span className="mono text-3xl font-bold text-ambar">{p.nivel}</span><span className="text-[#b8d6d2]">/ {p.nivel_max} nível</span></div>
        </div>
        <div className="mt-4 flex justify-between text-sm text-suave"><span>Pontos de abate (nível)</span><span className="mono text-texto">{p.pontos_abate} / {p.abate_necessario}</span></div>
        <div className="mt-1.5 h-3 rounded-md bg-painel2"><div className="h-full rounded-md bg-teal transition-all" style={{ width: `${pct}%` }} /></div>
        <p className="mt-1.5 text-xs text-suave">Cada nível dá +{p.pontos_por_nivel} pontos de atributo. No nível {p.nivel_max} o reset é liberado.</p>
        <dl className="mt-4 grid grid-cols-[1fr_auto] gap-y-2 text-sm">
          <dt className="text-suave">Custo do reset</dt><dd className="mono text-ambar font-bold">{p.custo_reset} nutrientes</dd>
          <dt className="text-suave">Você tem</dt><dd className="mono font-bold">{p.nutrientes} nutrientes</dd>
          <dt className="text-suave">Bônus deste reset</dt><dd className="mono text-teal font-bold">+{p.ganha_pontos} pontos</dd>
          <dt className="text-suave">Recomeça no nível 1 com</dt><dd className="mono text-teal font-bold">{p.pontos_apos_reset} pontos</dd>
        </dl>
        <button className="btn w-full mt-5" disabled={!podeResetar} onClick={() => confirm(`Resetar agora? Você volta ao nível 1, os atributos zeram e você recomeça com ${p.pontos_apos_reset} pontos.`) && agir(() => api<Personagem>("/personagem/resetar", { método: "POST", corpo: {} }), "Reset feito! Distribua seus pontos.")}>Resetar agora</button>
        <p className="mt-3 text-xs text-suave">Como no MU: o reset zera nível e atributos, mas os pontos de todos os resets se somam — cada reset te deixa mais forte. Sua bactéria também muda de visual com os resets (flagelos, cápsula, cor dourada…).</p>
        <Link to="/jogar" className="btn btn-ghost w-full mt-4">Ir para o jogo</Link>
      </section>

      <section className="card">
        <div className="flex justify-between items-baseline"><div className="rotulo">Atributos</div><b className="text-ambar text-sm">{livres} pontos livres</b></div>
        <div className="mt-3 flex flex-col gap-2.5">
          {ATRS.map(([k, nome, desc]) => (
            <div key={k} className="bg-painel2 rounded-xl px-3 py-2.5 flex items-center gap-2">
              <div className="flex-1 min-w-0"><b>{nome}</b><div className="text-xs text-[#b8d6d2]">{desc}</div></div>
              <button className="btn btn-ghost !min-h-[40px] !w-10 !p-0" aria-label={`menos ${nome}`} onClick={() => mexe(k, -1)}>−</button>
              <b className="mono w-16 text-center" title={`base ${p.base[k]} + ${p[k]} distribuídos`}>{p.base[k] + p[k]}{add[k] ? <span className="text-teal">+{add[k]}</span> : null}</b>
              <button className="btn !min-h-[40px] !w-10 !p-0" aria-label={`mais ${nome}`} onClick={() => mexe(k, 1)} onDoubleClick={() => mexe(k, 1, 9)}>+</button>
            </div>
          ))}
        </div>
        <div className="mt-4 flex gap-2.5">
          <button className="btn btn-ghost flex-1" onClick={() => { const q = Math.floor(p.pontos_livres / 4); const r = p.pontos_livres - q * 3; setAdd({ forca: q, agilidade: q, energia: q, vida: r }); }}>Distribuir igual</button>
          <button className="btn flex-1" disabled={usados === 0} onClick={() => agir(() => api<Personagem>("/personagem/atributos", { corpo: add }), "Atributos salvos.")}>Confirmar</button>
        </div>
        <div className="mt-4 text-xs text-suave mono grid grid-cols-3 gap-1">
          <span>Vida {p.stats.hp_max}</span><span>Dano {p.stats.dano}</span><span>Defesa {p.stats.defesa}</span>
          <span>Veloc. {Math.round(p.stats.velocidade)}</span><span>Habil. {p.stats.skill_cd}s</span><span>Regen. {p.stats.regen}/s</span>
          <span>Crítico {p.stats.crit}%</span><span>Excel. {p.stats.exc}%</span><span>Redução {p.stats.dd}%</span>
          <span>Ataques/s {p.stats.ataques_por_s}</span><span>Fôlego {p.stats.folego_max}</span>
        </div>
        {msg && <p className="mt-3 text-teal text-sm">{msg}</p>}
        {erro && <p role="alert" className="mt-3 text-magenta text-sm">{erro}</p>}
      </section>

      <section className="card">
        <div className="rotulo">Classe</div>
        <div className="mt-1 text-lg font-bold">{p.classe_info.nome} <span className="text-sm text-suave">· {p.classe_info.papel} (como o {p.classe_info.mu})</span></div>
        <p className="text-sm text-[#cfe6e2]">{p.classe_info.descricao} Formato: {p.classe_info.forma}. Habilidade: <b>{p.classe_info.skill}</b>.</p>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {p.classes.map((c) => (
            <button key={c.codigo} disabled={!c.liberada || c.codigo === p.classe} title={c.descricao}
              onClick={() => confirm(`Trocar para ${c.nome}? Seus pontos distribuídos voltam para você redistribuir.`) && agir(() => api<Personagem>("/personagem/classe", { corpo: { classe: c.codigo } }), `Agora você é ${c.nome}!`)}
              className={`rounded-xl p-2 text-left text-xs border ${c.codigo === p.classe ? "border-teal bg-teal/10" : "border-borda bg-painel2"} disabled:opacity-60`}>
              <b className="text-sm">{c.nome}</b><div className="text-suave">{c.papel}</div>
              <div className={c.liberada ? "text-teal" : "text-ambar"}>{c.codigo === p.classe ? "Atual" : c.liberada ? "Liberada — trocar" : `Libera com ${c.req_resets} resets`}</div>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <div className="rotulo mb-2">Missões diárias</div>
        <Missoes />
      </section>

      <section className="card md:col-span-2">
        <Bolsa onMudou={carregar} />
      </section>
    </div>
  );
}
