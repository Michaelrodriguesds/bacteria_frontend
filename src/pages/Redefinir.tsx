import { useState, type FormEvent } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";

export default function Redefinir() {
  const [q] = useSearchParams();
  const [senha, setSenha] = useState(""); const [ok, setOk] = useState(false); const [erro, setErro] = useState("");
  async function enviar(e: FormEvent) {
    e.preventDefault(); setErro("");
    try { await api("/auth/redefinir-senha", { corpo: { token: q.get("token") ?? "", senha } }); setOk(true); }
    catch (x) { setErro((x as Error).message); }
  }
  return (
    <form onSubmit={enviar} className="card max-w-md mx-auto flex flex-col gap-3">
      <h1 className="text-xl font-bold">Nova senha</h1>
      {ok ? <><p className="text-teal">Senha alterada.</p><Link to="/" className="btn">Entrar</Link></> : <>
        <input className="campo" type="password" minLength={8} required placeholder="Nova senha (mín. 8)" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" />
        {erro && <p role="alert" className="text-magenta text-sm">{erro}</p>}
        <button className="btn">Salvar</button></>}
    </form>
  );
}
