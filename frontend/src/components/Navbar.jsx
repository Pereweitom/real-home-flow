import { ConnectButton } from "@rainbow-me/rainbowkit";
import { Link, useLocation } from "react-router-dom";
import { useRole } from "../hooks/useRole.js";

/**
 * Top navigation bar with wallet connection and role-based nav links.
 */
export default function Navbar() {
  const { isLandlord, isTenant, isConnected } = useRole();
  const location = useLocation();

  const navLink = (to, label) => (
    <Link
      to={to}
      className={`px-3 py-2 rounded-md text-sm font-medium transition-colors ${
        location.pathname === to
          ? "bg-indigo-600 text-white"
          : "text-gray-300 hover:bg-gray-800 hover:text-white"
      }`}
    >
      {label}
    </Link>
  );

  return (
    <nav className="bg-gray-900 border-b border-gray-800 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center space-x-2">
            <span className="text-2xl">🏠</span>
            <span className="text-xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent">
              RentDAO
            </span>
          </Link>

          {/* Nav Links */}
          <div className="hidden md:flex items-center space-x-2">
            {navLink("/", "Home")}
            {isConnected && navLink("/dashboard", "Dashboard")}
            {isConnected && isLandlord && navLink("/properties", "Properties")}
            {isConnected && navLink("/leases", "Leases")}
            {isConnected && navLink("/maintenance", "Maintenance")}
            {isConnected && navLink("/disputes", "Disputes")}
          </div>

          {/* Wallet + Role Badge */}
          <div className="flex items-center space-x-3">
            {isConnected && (
              <div className="hidden sm:flex items-center space-x-2">
                {isLandlord && (
                  <span className="px-2 py-1 text-xs rounded-full bg-purple-500/20 text-purple-400 border border-purple-500/30">
                    Landlord
                  </span>
                )}
                {isTenant && (
                  <span className="px-2 py-1 text-xs rounded-full bg-blue-500/20 text-blue-400 border border-blue-500/30">
                    Tenant
                  </span>
                )}
              </div>
            )}
            <ConnectButton
              showBalance={false}
              chainStatus="icon"
              accountStatus="avatar"
            />
          </div>
        </div>

        {/* Mobile nav */}
        {isConnected && (
          <div className="md:hidden flex overflow-x-auto space-x-2 pb-3">
            {navLink("/dashboard", "Dashboard")}
            {isLandlord && navLink("/properties", "Properties")}
            {navLink("/leases", "Leases")}
            {navLink("/maintenance", "Maintenance")}
            {navLink("/disputes", "Disputes")}
          </div>
        )}
      </div>
    </nav>
  );
}
