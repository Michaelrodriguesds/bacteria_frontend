import { useEffect, useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import { api, getToken, NOME_CLASSE, setToken } from "../lib/api";

interface Evento { nome: string; descricao: string; proximo: string; em_minutos: number }
interface Rank { resets: { pos: number; nome: string; resets: number; classe: string }[]; online: number }
interface Noticia { data: string; titulo: string; texto: string }

const INICIAIS = [
  { codigo: "staphylococcus", papel: "Guerreiro", icone: "🗡️", desc: "Luta de perto e aguenta muito." },
  { codigo: "clostridium", papel: "Mago", icone: "🔮", desc: "Magia de longe e veneno em área." },
  { codigo: "lactobacillus", papel: "Arqueiro / Suporte", icone: "🏹", desc: "Atira de longe e cura aliados." },
];

function Auth() {
  const nav = useNavigate();
  const [aba, setAba] = useState<"cadastro" | "login" | "esqueci">("cadastro");
  const [f, setF] = useState({ usuario: "", email: "", senha: "", nascimento: "", classe: "staphylococcus" });
  const [erro, setErro] = useState(""); const [info, setInfo] = useState(""); const [carregando, setCarregando] = useState(false);
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement>) => setF({ ...f, [k]: e.target.value });

  async function enviar(e: FormEvent) {
    e.preventDefault(); setErro(""); setInfo(""); setCarregando(true);
    try {
      if (aba === "esqueci") {
        const r = await api<{ mensagem: string }>("/auth/esqueci-senha", { corpo: { email: f.email } });
        setInfo(r.mensagem);
      } else {
        const corpo = aba === "cadastro" ? f : { email: f.email, senha: f.senha };
        const r = await api<{ token: string }>(`/auth/${aba}`, { corpo });
        setToken(r.token); nav("/conta");
      }
    } catch (x) { setErro((x as Error).message); } finally { setCarregando(false); }
  }
  const aba_ = (id: typeof aba, t: string) => (
    <button type="button" onClick={() => { setAba(id); setErro(""); setInfo(""); }}
      className={`px-3.5 py-2 rounded-full text-sm font-bold ${aba === id ? "bg-teal text-[#04201b]" : "bg-painel2"}`}>{t}</button>
  );
  return (
    <form onSubmit={enviar} className="card flex flex-col gap-3">
      <div className="flex gap-2 flex-wrap">{aba_("cadastro", "Criar conta")}{aba_("login", "Entrar")}{aba_("esqueci", "Esqueci a senha")}</div>
      {aba === "cadastro" && <label className="text-sm text-suave">Nome de usuário<input className="campo mt-1" required minLength={3} maxLength={16} value={f.usuario} onChange={set("usuario")} autoComplete="username" /></label>}
      <label className="text-sm text-suave">E-mail<input className="campo mt-1" type="email" required value={f.email} onChange={set("email")} autoComplete="email" /></label>
      {aba !== "esqueci" && <label className="text-sm text-suave">Senha (mín. 8)<input className="campo mt-1" type="password" required minLength={8} value={f.senha} onChange={set("senha")} autoComplete={aba === "login" ? "current-password" : "new-password"} /></label>}
      {aba === "cadastro" && <label className="text-sm text-suave">Data de nascimento<input className="campo mt-1" type="date" required value={f.nascimento} onChange={set("nascimento")} /></label>}
      {aba === "cadastro" && (
        <div>
          <div className="text-sm text-suave mb-1">Escolha sua classe</div>
          <div className="grid grid-cols-3 gap-2">
            {INICIAIS.map((c) => (
              <button type="button" key={c.codigo} onClick={() => setF({ ...f, classe: c.codigo })}
                className={`rounded-xl p-2 text-left bg-painel2 border ${f.classe === c.codigo ? "border-teal ring-1 ring-teal" : "border-borda"}`}>
                <div className="text-xl">{c.icone}</div>
                <div className="text-xs font-bold leading-tight">{NOME_CLASSE[c.codigo]}</div>
                <div className="text-[10px] text-suave leading-tight">{c.papel}</div>
              </button>
            ))}
          </div>
          <p className="text-xs text-suave mt-1">{INICIAIS.find((c) => c.codigo === f.classe)?.desc} Outras 3 classes liberam com resets.</p>
        </div>
      )}
      {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
      {info && <p className="text-teal text-sm">{info}</p>}
      <button className="btn" disabled={carregando}>{aba === "cadastro" ? "Criar conta" : aba === "login" ? "Entrar" : "Enviar link"}</button>
    </form>
  );
}

export default function Home() {
  const [ev, setEv] = useState<Evento[]>([]); const [ativo, setAtivo] = useState<{ nome: string; termina: string } | null>(null);
  const [rk, setRk] = useState<Rank | null>(null); const [nt, setNt] = useState<Noticia[]>([]);
  const logado = !!getToken();
  useEffect(() => {
    api<{ eventos: Evento[]; ativo: { nome: string; termina: string } | null }>("/eventos").then((r) => { setEv(r.eventos); setAtivo(r.ativo); }).catch(() => {});
    api<Rank>("/ranking?limite=10").then(setRk).catch(() => {});
    api<{ noticias: Noticia[] }>("/noticias").then((r) => setNt(r.noticias)).catch(() => {});
  }, []);
  return (
    <div className="grid gap-5 md:grid-cols-5">
      <section className="card md:col-span-3">
        <div className="rotulo !text-teal font-bold">Servidor aberto{rk ? ` · ${rk.online} online` : ""}</div>
        <h1 className="mt-2 text-3xl font-bold leading-tight">Evolua sua bactéria. Resete. Domine o ranking.</h1>
        <p className="mt-3 text-[#b8d6d2]">Um MMORPG de reset no estilo MU Online, com bactérias. 6 classes, 4 mapas cada vez mais difíceis, itens Mutantes, Ferreira que melhora até +15, Máquina do Caos, flagelos (asas), chefes mundiais e guildas. Feito para jogar no celular — morrer não perde nada.</p>
        {ativo && <div className="mt-3 inline-block bg-[#ffd84a] text-[#3a2a00] font-bold rounded-full px-3 py-1 text-sm">⚡ Agora: {ativo.nome} (até {ativo.termina})</div>}
        <div className="mt-4 flex gap-2 flex-wrap"><Link to="/guia" className="btn btn-ghost">Guia do jogo</Link><Link to="/ranking" className="btn btn-ghost">Ranking</Link></div>
      </section>
      <div className="md:col-span-2 md:row-span-2">{logado ? <div className="card"><p className="mb-3">Você já está dentro.</p><Link to="/jogar" className="btn">Jogar agora</Link></div> : <Auth />}</div>
      <section className="card md:col-span-3 grid sm:grid-cols-2 gap-5">
        <div>
          <div className="rotulo">Próximos eventos</div>
          <div className="mt-3 flex flex-col gap-2 text-sm">
            {ev.map((e) => (
              <div key={e.nome} className="bg-painel2 rounded-xl px-3 py-2.5">
                <div className="flex justify-between gap-2"><span>{e.nome}</span><b className="mono text-ambar">{e.em_minutos < 60 ? `em ${e.em_minutos} min` : e.proximo}</b></div>
                <div className="text-xs text-suave mt-0.5">{e.descricao}</div>
              </div>
            ))}
          </div>
        </div>
        <div>
          <div className="rotulo">Top resets</div>
          <ol className="mt-3 flex flex-col gap-2 text-sm mono">
            {rk?.resets.map((r) => <li key={r.pos} className="flex justify-between gap-2"><span className="truncate"><b className="text-ambar">{r.pos}</b> {r.nome} <span className="text-suave text-xs">{NOME_CLASSE[r.classe] ?? ""}</span></span><span>{r.resets}</span></li>)}
            {rk && rk.resets.length === 0 && <li className="text-suave">Ninguém ainda. Seja o primeiro.</li>}
          </ol>
        </div>
      </section>
      <section className="card md:col-span-5">
        <div className="rotulo">Notícias</div>
        <div className="mt-3 grid md:grid-cols-3 gap-3">
          {nt.map((n) => (
            <article key={n.titulo} className="bg-painel2 rounded-xl p-3">
              <div className="text-xs text-suave mono">{n.data}</div>
              <h3 className="font-bold mt-1">{n.titulo}</h3>
              <p className="text-sm text-[#cfe6e2] mt-1">{n.texto}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
