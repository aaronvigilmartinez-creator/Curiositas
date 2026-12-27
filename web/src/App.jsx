import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Curiositas from "./components/Curiositas";
import AuthPanel from "./auth/AuthPanel";
import SecurityProbe from "./auth/SecurityProbe";
import { AuthProvider } from "./auth/AuthContext";

const CardArchive = lazy(() => import("./cards/CardArchive"));

function Home() {
  return (
    <>
      <Curiositas />
      <AuthPanel />
      {import.meta.env.DEV && <SecurityProbe />}
    </>
  );
}

export default function App() {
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
