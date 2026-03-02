import { useAccount } from "wagmi";
import { Link } from "react-router-dom";
import { useRole } from "../hooks/useRole.js";
import {
  useLandlordProperties,
  useLandlordLeases,
  useTenantLeases,
} from "../hooks/useContracts.js";
import {
  GOVERNANCE_TOKEN_ADDRESS,
  GOVERNANCE_TOKEN_ABI,
} from "../utils/contracts.js";
import { useReadContract } from "wagmi";
import { formatETH } from "../utils/helpers.js";

/**
 * Dashboard page — dynamic based on user role.
 */
export default function DashboardPage() {
  const { address, isConnected } = useAccount();
  const { isLandlord, isTenant } = useRole();
  const { propertyIds } = useLandlordProperties();
  const { leaseIds: landlordLeaseIds } = useLandlordLeases();
  const { leaseIds: tenantLeaseIds } = useTenantLeases();

  const { data: tokenBalance } = useReadContract({
    address: GOVERNANCE_TOKEN_ADDRESS,
    abi: GOVERNANCE_TOKEN_ABI,
    functionName: "balanceOf",
    args: [address],
    query: { enabled: !!address },
  });

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 text-lg">
          Connect your wallet to view the dashboard.
        </p>
      </div>
    );
  }

  const StatCard = ({ label, value, icon, to }) => (
    <Link
      to={to}
      className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-indigo-500/50 transition-colors group"
    >
      <div className="flex items-center justify-between mb-2">
        <span className="text-3xl">{icon}</span>
        <span className="text-2xl font-bold text-white">{value}</span>
      </div>
      <p className="text-sm text-gray-400 group-hover:text-gray-300 transition-colors">
        {label}
      </p>
    </Link>
  );

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Dashboard</h1>
        <p className="text-gray-400">
          Welcome back!{" "}
          {isLandlord && isTenant
            ? "You are both a Landlord and Tenant."
            : isLandlord
            ? "You are a Landlord."
            : isTenant
            ? "You are a Tenant."
            : "Register a property or get assigned a lease to get started."}
        </p>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {isLandlord && (
          <>
            <StatCard
              label="My Properties"
              value={propertyIds.length}
              icon="🏘️"
              to="/properties"
            />
            <StatCard
              label="My Leases (Landlord)"
              value={landlordLeaseIds.length}
              icon="📝"
              to="/leases"
            />
          </>
        )}
        {isTenant && (
          <StatCard
            label="My Leases (Tenant)"
            value={tenantLeaseIds.length}
            icon="📋"
            to="/leases"
          />
        )}
        <StatCard
          label="RDAO Tokens"
          value={tokenBalance ? formatETH(tokenBalance) : "0"}
          icon="🪙"
          to="/disputes"
        />
      </div>

      {/* Quick Actions */}
      <div className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50">
        <h2 className="text-lg font-semibold text-white mb-4">Quick Actions</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          <Link
            to="/properties"
            className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-2xl">🏠</span>
            <div>
              <p className="text-sm font-medium text-white">
                Register Property
              </p>
              <p className="text-xs text-gray-400">
                Add a new property listing
              </p>
            </div>
          </Link>
          <Link
            to="/leases"
            className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-2xl">📝</span>
            <div>
              <p className="text-sm font-medium text-white">
                {isLandlord ? "Create Lease" : "View Leases"}
              </p>
              <p className="text-xs text-gray-400">
                {isLandlord
                  ? "Create a new lease agreement"
                  : "View your lease details"}
              </p>
            </div>
          </Link>
          <Link
            to="/maintenance"
            className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-2xl">🔧</span>
            <div>
              <p className="text-sm font-medium text-white">Maintenance</p>
              <p className="text-xs text-gray-400">
                Manage maintenance requests
              </p>
            </div>
          </Link>
          <Link
            to="/disputes"
            className="flex items-center gap-3 p-4 bg-gray-700/50 rounded-lg hover:bg-gray-700 transition-colors"
          >
            <span className="text-2xl">⚖️</span>
            <div>
              <p className="text-sm font-medium text-white">Disputes</p>
              <p className="text-xs text-gray-400">View & vote on disputes</p>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
