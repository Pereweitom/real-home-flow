import { useState } from "react";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { useDispute } from "../hooks/useContracts.js";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";
import { formatETH, formatDate } from "../utils/helpers.js";
import StatusBadge from "./StatusBadge.jsx";
import toast from "react-hot-toast";

/**
 * Panel for viewing and voting on a dispute.
 */
export default function DisputePanel({ disputeId }) {
  const { dispute, refetch } = useDispute(disputeId);
  const [choice, setChoice] = useState(1);

  const { writeContract: castVote, data: voteHash } = useWriteContract();
  const { isLoading: isVoting } = useWaitForTransactionReceipt({
    hash: voteHash,
  });

  const { writeContract: executeDecision, data: execHash } = useWriteContract();
  const { isLoading: isExecuting } = useWaitForTransactionReceipt({
    hash: execHash,
  });

  if (!dispute) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-3/4 mb-4"></div>
      </div>
    );
  }

  const totalVotes =
    (dispute.votesLandlord || 0n) +
    (dispute.votesTenant || 0n) +
    (dispute.votesSplit || 0n);

  const votePercent = (votes) => {
    if (totalVotes === 0n) return 0;
    return Number((votes * 100n) / totalVotes);
  };

  const handleVote = () => {
    castVote(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "vote",
        args: [BigInt(disputeId), choice],
      },
      {
        onSuccess: () => {
          toast.success("Vote cast successfully!");
          refetch();
        },
        onError: (err) => toast.error(err.shortMessage || "Vote failed"),
      },
    );
  };

  const handleExecute = () => {
    executeDecision(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "executeDecision",
        args: [BigInt(disputeId)],
      },
      {
        onSuccess: () => {
          toast.success("Decision executed!");
          refetch();
        },
        onError: (err) => toast.error(err.shortMessage || "Execution failed"),
      },
    );
  };

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700">
      <div className="flex items-start justify-between mb-4">
        <h3 className="text-lg font-semibold text-white">
          Dispute #{dispute.disputeId?.toString()}
        </h3>
        <StatusBadge status={dispute.executed ? "Resolved" : "Disputed"} />
      </div>

      <div className="grid grid-cols-2 gap-3 text-sm mb-6">
        <div>
          <p className="text-gray-400">Lease</p>
          <p className="text-white">#{dispute.leaseId?.toString()}</p>
        </div>
        <div>
          <p className="text-gray-400">Escrow</p>
          <p className="text-white">{formatETH(dispute.totalEscrow)} ETH</p>
        </div>
        <div>
          <p className="text-gray-400">Raised</p>
          <p className="text-white">{formatDate(dispute.createdAt)}</p>
        </div>
        <div>
          <p className="text-gray-400">Raised By</p>
          <p className="text-white text-xs">{dispute.raisedBy}</p>
        </div>
      </div>

      {/* Vote Breakdown */}
      <div className="mb-6">
        <h4 className="text-sm font-medium text-gray-300 mb-3">Vote Results</h4>
        <div className="space-y-2">
          {[
            {
              label: "Release to Landlord",
              votes: dispute.votesLandlord,
              color: "bg-purple-500",
            },
            {
              label: "Refund Tenant",
              votes: dispute.votesTenant,
              color: "bg-blue-500",
            },
            {
              label: "Split 50/50",
              votes: dispute.votesSplit,
              color: "bg-yellow-500",
            },
          ].map(({ label, votes, color }) => (
            <div key={label}>
              <div className="flex justify-between text-xs text-gray-400 mb-1">
                <span>{label}</span>
                <span>{votePercent(votes)}%</span>
              </div>
              <div className="w-full bg-gray-700 rounded-full h-2">
                <div
                  className={`${color} h-2 rounded-full transition-all`}
                  style={{ width: `${votePercent(votes)}%` }}
                ></div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Voting Actions */}
      {!dispute.executed && (
        <div className="space-y-4">
          <div>
            <label className="block text-sm text-gray-400 mb-2">
              Cast Your Vote
            </label>
            <div className="flex gap-2">
              {[
                { value: 1, label: "Landlord" },
                { value: 2, label: "Tenant" },
                { value: 3, label: "Split" },
              ].map(({ value, label }) => (
                <button
                  key={value}
                  onClick={() => setChoice(value)}
                  className={`flex-1 px-3 py-2 text-sm rounded-lg border transition-colors ${
                    choice === value
                      ? "bg-indigo-600 border-indigo-500 text-white"
                      : "bg-gray-700 border-gray-600 text-gray-300 hover:border-indigo-500/50"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handleVote}
              disabled={isVoting}
              className="flex-1 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isVoting ? "Voting..." : "Submit Vote"}
            </button>
            <button
              onClick={handleExecute}
              disabled={isExecuting}
              className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isExecuting ? "Executing..." : "Execute Decision"}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
