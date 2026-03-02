import { useState } from "react";
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
} from "wagmi";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";
import { useRole } from "../hooks/useRole.js";
import {
  useLandlordLeases,
  useTenantLeases,
  useLeaseMaintenanceRequests,
} from "../hooks/useContracts.js";
import MaintenanceBoard from "../components/MaintenanceBoard.jsx";
import toast from "react-hot-toast";

/**
 * Maintenance requests per lease sub-view.
 */
function LeaseMaintenanceSection({ leaseId, isLandlord, isTenant }) {
  const { requestIds, refetch } = useLeaseMaintenanceRequests(leaseId);
  const { writeContract } = useWriteContract();

  const handleResolve = (requestId) => {
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "markResolved",
        args: [BigInt(requestId)],
      },
      {
        onSuccess: () => {
          toast.success("Marked as resolved");
          setTimeout(() => refetch(), 2000);
        },
        onError: (err) => toast.error(err.shortMessage || "Failed"),
      },
    );
  };

  const handleApprove = (requestId) => {
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "approveResolution",
        args: [BigInt(requestId)],
      },
      {
        onSuccess: () => {
          toast.success("Resolution approved");
          setTimeout(() => refetch(), 2000);
        },
        onError: (err) => toast.error(err.shortMessage || "Failed"),
      },
    );
  };

  return (
    <MaintenanceBoard
      requestIds={requestIds}
      isLandlord={isLandlord}
      isTenant={isTenant}
      onResolve={handleResolve}
      onApprove={handleApprove}
    />
  );
}

/**
 * Maintenance page — create requests (tenant), resolve (landlord), approve (tenant).
 */
export default function MaintenancePage() {
  const { isConnected } = useAccount();
  const { isLandlord, isTenant } = useRole();
  const { leaseIds: landlordLeaseIds } = useLandlordLeases();
  const { leaseIds: tenantLeaseIds } = useTenantLeases();

  const [selectedLeaseId, setSelectedLeaseId] = useState("");
  const [description, setDescription] = useState("");

  const { writeContract, data: txHash } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash: txHash });

  const handleCreateRequest = (e) => {
    e.preventDefault();
    if (!selectedLeaseId || !description.trim()) {
      toast.error("Select a lease and enter a description");
      return;
    }
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "createMaintenanceRequest",
        args: [BigInt(selectedLeaseId), description],
      },
      {
        onSuccess: () => {
          toast.success("Maintenance request created!");
          setDescription("");
        },
        onError: (err) => toast.error(err.shortMessage || "Failed"),
      },
    );
  };

  // Combine all lease IDs
  const allLeaseIds = [
    ...new Set([
      ...landlordLeaseIds.map((id) => id.toString()),
      ...tenantLeaseIds.map((id) => id.toString()),
    ]),
  ];

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 text-lg">
          Connect your wallet to manage maintenance.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-8">
        Maintenance Requests
      </h1>

      {/* Create Request Form (Tenant only) */}
      {isTenant && (
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">
            Submit Maintenance Request
          </h2>
          <form onSubmit={handleCreateRequest} className="space-y-4">
            <div>
              <label className="block text-sm text-gray-400 mb-1">Lease</label>
              <select
                value={selectedLeaseId}
                onChange={(e) => setSelectedLeaseId(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              >
                <option value="">Select a lease...</option>
                {tenantLeaseIds.map((id) => (
                  <option key={id.toString()} value={id.toString()}>
                    Lease #{id.toString()}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Description
              </label>
              <textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the issue..."
                rows={3}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 resize-none"
                required
              />
            </div>
            <button
              type="submit"
              disabled={isLoading}
              className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Submitting..." : "Submit Request"}
            </button>
          </form>
        </div>
      )}

      {/* Requests per Lease */}
      {allLeaseIds.length > 0 ? (
        <div className="space-y-8">
          {allLeaseIds.map((leaseId) => (
            <div
              key={leaseId}
              className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50"
            >
              <h3 className="text-lg font-semibold text-white mb-4">
                Lease #{leaseId}
              </h3>
              <LeaseMaintenanceSection
                leaseId={BigInt(leaseId)}
                isLandlord={isLandlord}
                isTenant={isTenant}
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-4">🔧</p>
          <p>No leases found. Maintenance requests are organized by lease.</p>
        </div>
      )}
    </div>
  );
}
