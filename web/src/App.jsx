import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Curiositas, { HomeFooter } from "./components/Curiositas";
import AuthPanel from "./auth/AuthPanel";
import SecurityProbe from "./auth/SecurityProbe";
import { AuthProvider } from "./auth/AuthContext";
import Voyage from "./sky/Voyage";
import { recordVisit } from "./services/siteService";
import Meaning from "./components/Meaning";

const CardArchive = lazy(() => import("./cards/CardArchive"));

function Home() {
  return (
    <>
      <Curiositas />
      <AuthPanel />
      <HomeFooter />
      {import.meta.env.DEV && <SecurityProbe />}
    </>
  );
}

export default function App() {
  const { pathname } = useLocation();
  useEffect(() => recordVisit(pathname), [pathname]);

  return (
    <AuthProvider>
      <Voyage />
      <Routes>
        <Route
          path="/cards/*"
          element={
            <Suspense fallback={<p data-loading>Loading…</p>}>
              <CardArchive />
            </Suspense>
          }
        />
        <Route path="/meaning" element={<Meaning />} />
        <Route path="*" element={<Home />} />
      </Routes>
    </AuthProvider>
  );
}
