import { BrowserRouter, Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import Navbar from "./components/Navbar.jsx";
import LandingPage from "./pages/LandingPage.jsx";
import DashboardPage from "./pages/DashboardPage.jsx";
import PropertiesPage from "./pages/PropertiesPage.jsx";
import LeasesPage from "./pages/LeasesPage.jsx";
import MaintenancePage from "./pages/MaintenancePage.jsx";
import DisputesPage from "./pages/DisputesPage.jsx";

/**
 * Root application component with routing.
 */
function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-gray-950 text-gray-100">
        <Navbar />
        <main>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/dashboard" element={<DashboardPage />} />
            <Route path="/properties" element={<PropertiesPage />} />
            <Route path="/leases" element={<LeasesPage />} />
            <Route path="/maintenance" element={<MaintenancePage />} />
            <Route path="/disputes" element={<DisputesPage />} />
          </Routes>
        </main>
        <Toaster
          position="bottom-right"
          toastOptions={{
            style: {
              background: "#1f2937",
              color: "#f3f4f6",
              border: "1px solid #374151",
            },
          }}
        />
      </div>
    </BrowserRouter>
  );
}

export default App;
