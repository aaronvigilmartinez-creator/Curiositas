import { lazy, Suspense, useEffect } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import Curiositas, { HomeFooter } from "./components/Curiositas";
import AuthPanel from "./auth/AuthPanel";
import SecurityProbe from "./auth/SecurityProbe";
import { AuthProvider } from "./auth/AuthContext";
import { recordVisit } from "./services/siteService";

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
      <Routes>
        <Route
          path="/cards/*"
          element={
            <Suspense fallback={<p>Loading…</p>}>
              <CardArchive />
            </Suspense>
          }
        />
        <Route path="*" element={<Home />} />
      </Routes>
    </AuthProvider>
  );
}
