import { useLease } from "../hooks/useContracts.js";
import StatusBadge from "./StatusBadge.jsx";
import { shortenAddress, formatETH, formatDate } from "../utils/helpers.js";

/**
 * Card displaying lease information.
 */
export default function LeaseCard({ leaseId, actions }) {
  const { lease } = useLease(leaseId);

  if (!lease) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-3/4 mb-4"></div>
        <div className="h-4 bg-gray-700 rounded w-1/2"></div>
      </div>
    );
  }

  const getStatus = () => {
    if (!lease.confirmed) return "Pending";
    if (lease.active) return "Active";
    return "Inactive";
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-indigo-500/50 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">
          Lease #{lease.leaseId?.toString()}
        </h3>
        <StatusBadge status={getStatus()} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm mb-4">
        <div>
          <p className="text-gray-400">Property</p>
          <p className="text-white">#{lease.propertyId?.toString()}</p>
        </div>
        <div>
          <p className="text-gray-400">Rent</p>
          <p className="text-white">{formatETH(lease.rentAmount)} ETH</p>
        </div>
        <div>
          <p className="text-gray-400">Landlord</p>
          <p className="text-white">{shortenAddress(lease.landlord)}</p>
        </div>
        <div>
          <p className="text-gray-400">Tenant</p>
          <p className="text-white">{shortenAddress(lease.tenant)}</p>
        </div>
        <div>
          <p className="text-gray-400">Due Date</p>
          <p className="text-white">{formatDate(lease.dueDate)}</p>
        </div>
        <div>
          <p className="text-gray-400">Deposit</p>
          <p className="text-white">{formatETH(lease.securityDeposit)} ETH</p>
        </div>
      </div>

      {/* Action buttons passed from parent */}
      {actions && (
        <div className="flex flex-wrap gap-2 mt-4">{actions(lease)}</div>
      )}
    </div>
  );
}
