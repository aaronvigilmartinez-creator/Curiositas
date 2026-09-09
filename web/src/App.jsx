import Curiositas from "./components/Curiositas";
import AuthPanel from "./auth/AuthPanel";
import SecurityProbe from "./auth/SecurityProbe";
import { AuthProvider } from "./auth/AuthContext";

function AppContent() {
  return (
    <>
      <Curiositas />
      <AuthPanel />
      <SecurityProbe />
    </>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppContent />
    </AuthProvider>
  );
}