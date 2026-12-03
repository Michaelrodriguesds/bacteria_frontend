import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import { getToken, setToken } from "../lib/api";

export default function Layout() {
  const nav = useNavigate();
  const logado = !!getToken();
  const item = ({ isActive }: { isActive: boolean }) => `whitespace-nowrap px-1 ${isActive ? "text-teal" : "text-suave hover:text-texto"}`;
  return (
    <div className="min-h-full flex flex-col">
      <header className="sticky top-0 z-10 bg-[#071c24] border-b border-borda">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center gap-3 text-sm font-bold">
          <Link to="/" className="text-teal text-lg tracking-wide shrink-0">BACTERIA</Link>
          <nav className="flex items-center gap-3 overflow-x-auto flex-1 min-w-0 [scrollbar-width:none]">
            <NavLink to="/ranking" className={item}>Ranking</NavLink>
            <NavLink to="/guia" className={item}>Guia</NavLink>
            <NavLink to="/guildas" className={item}>Guildas</NavLink>
            <NavLink to="/loja" className={item}>Loja / VIP</NavLink>
            {logado && <NavLink to="/conta" className={item}>Conta</NavLink>}
            {logado && <button className="text-suave whitespace-nowrap" onClick={() => { setToken(null); nav("/"); }}>Sair</button>}
          </nav>
          {logado && <Link to="/jogar" className="btn !py-2 !min-h-0 shrink-0">Jogar</Link>}
        </div>
      </header>
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6"><Outlet /></main>
      <footer className="text-center text-xs text-suave py-6 px-4">
        Créditos valem só dentro do jogo e não podem ser sacados. Compras só para maiores de 18 anos. Idade mínima para jogar: 14 anos.
      </footer>
    </div>
  );
}
