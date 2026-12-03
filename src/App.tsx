import { Navigate, Route, Routes } from "react-router-dom";
import { getToken } from "./lib/api";
import Layout from "./pages/Layout";
import Home from "./pages/Home";
import Conta from "./pages/Conta";
import Redefinir from "./pages/Redefinir";
import Guia from "./pages/Guia";
import Ranking from "./pages/Ranking";
import Guildas from "./pages/Guildas";
import Loja from "./pages/Loja";
import Admin from "./pages/Admin";
import Jogo from "./pages/Jogo";

function Privada({ children }: { children: React.ReactNode }) {
  return getToken() ? <>{children}</> : <Navigate to="/" replace />;
}

export default function App() {
  return (
    <Routes>
      <Route path="/jogar" element={<Privada><Jogo /></Privada>} />
      <Route element={<Layout />}>
        <Route path="/" element={<Home />} />
        <Route path="/guia" element={<Guia />} />
        <Route path="/como-resetar" element={<Navigate to="/guia" replace />} />
        <Route path="/ranking" element={<Ranking />} />
        <Route path="/guildas" element={<Guildas />} />
        <Route path="/loja" element={<Loja />} />
        <Route path="/admin" element={<Admin />} />
        <Route path="/redefinir" element={<Redefinir />} />
        <Route path="/conta" element={<Privada><Conta /></Privada>} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
