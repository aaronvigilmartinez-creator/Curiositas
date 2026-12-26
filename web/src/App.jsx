import { lazy, Suspense } from "react";
import { Route, Routes } from "react-router-dom";
import Curiositas from "./components/Curiositas";

const CardArchive = lazy(() => import("./cards/CardArchive"));

export default function App() {
  return (
    <Routes>
      <Route
        path="/cards/*"
        element={
          <Suspense fallback={<p>Loading…</p>}>
            <CardArchive />
          </Suspense>
        }
      />
      <Route path="*" element={<Curiositas />} />
    </Routes>
  );
}
