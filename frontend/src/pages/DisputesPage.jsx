import { useState } from "react";
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
  useReadContract,
} from "wagmi";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";
import { useRole } from "../hooks/useRole.js";
import {
  useLandlordLeases,
  useTenantLeases,
  useLeaseDispute,
} from "../hooks/useContracts.js";
import DisputePanel from "../components/DisputePanel.jsx";
import toast from "react-hot-toast";

/**
 * Dispute status per lease sub-view.
 */
function LeaseDisputeSection({ leaseId }) {
  const { hasDispute, disputeId } = useLeaseDispute(leaseId);
  const { writeContract } = useWriteContract();

  const handleRaiseDispute = () => {
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "raiseDispute",
        args: [BigInt(leaseId)],
      },
      {
        onSuccess: () => toast.success("Dispute raised!"),
        onError: (err) =>
          toast.error(err.shortMessage || "Failed to raise dispute"),
      },
    );
  };

  if (hasDispute && disputeId !== undefined) {
    return <DisputePanel disputeId={disputeId} />;
  }

  return (
    <div className="flex items-center justify-between p-4 bg-gray-700/30 rounded-lg">
      <p className="text-sm text-gray-400">No active dispute for this lease.</p>
      <button
        onClick={handleRaiseDispute}
        className="px-4 py-2 text-sm bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-colors"
      >
        Raise Dispute
      </button>
    </div>
  );
}

/**
 * All disputes view (showing all past/active disputes by ID).
 */
function AllDisputes() {
  const { data: nextDisputeId } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "nextDisputeId",
  });

  const count = nextDisputeId ? Number(nextDisputeId) : 0;

  if (count === 0) return null;

  return (
    <div className="mt-8">
      <h2 className="text-xl font-semibold text-white mb-4">All Disputes</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: count }, (_, i) => (
          <DisputePanel key={i} disputeId={BigInt(i)} />
        ))}
      </div>
    </div>
  );
}

/**
 * Disputes page — raise disputes, vote, execute decisions.
 */
export default function DisputesPage() {
  const { isConnected } = useAccount();
  const { isLandlord, isTenant } = useRole();
  const { leaseIds: landlordLeaseIds } = useLandlordLeases();
  const { leaseIds: tenantLeaseIds } = useTenantLeases();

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
          Connect your wallet to manage disputes.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-2">Dispute Resolution</h1>
      <p className="text-gray-400 mb-8">
        Raise disputes on leases and vote using RDAO governance tokens.
      </p>

      {/* Per-lease dispute sections */}
      {allLeaseIds.length > 0 ? (
        <div className="space-y-6">
          {allLeaseIds.map((leaseId) => (
            <div
              key={leaseId}
              className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50"
            >
              <h3 className="text-lg font-semibold text-white mb-4">
                Lease #{leaseId}
              </h3>
              <LeaseDisputeSection leaseId={leaseId} />
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-4">⚖️</p>
          <p>No leases found. Disputes are tied to lease agreements.</p>
        </div>
      )}

      {/* All Disputes (for voters) */}
      <AllDisputes />
    </div>
  );
}
