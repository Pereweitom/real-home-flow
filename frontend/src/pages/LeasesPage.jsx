import { useState } from "react";
import {
  useWriteContract,
  useWaitForTransactionReceipt,
  useAccount,
} from "wagmi";
import { parseEther } from "viem";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";
import { useRole } from "../hooks/useRole.js";
import {
  useLandlordLeases,
  useTenantLeases,
  useLeasePayments,
} from "../hooks/useContracts.js";
import LeaseCard from "../components/LeaseCard.jsx";
import PaymentHistory from "../components/PaymentHistory.jsx";
import toast from "react-hot-toast";

/**
 * Lease details & payment history sub-view.
 */
function LeaseDetails({ leaseId }) {
  const { paymentIds } = useLeasePayments(leaseId);

  return (
    <div className="mt-4">
      <h4 className="text-sm font-medium text-gray-400 mb-2">
        Payment History
      </h4>
      <PaymentHistory paymentIds={paymentIds} />
    </div>
  );
}

/**
 * Leases page — create (landlord), confirm & pay rent (tenant), view all.
 */
export default function LeasesPage() {
  const { isConnected } = useAccount();
  const { isLandlord, isTenant } = useRole();
  const { leaseIds: landlordLeaseIds, refetch: refetchLandlord } =
    useLandlordLeases();
  const { leaseIds: tenantLeaseIds, refetch: refetchTenant } =
    useTenantLeases();

  // Create lease form
  const [propertyId, setPropertyId] = useState("");
  const [tenantAddr, setTenantAddr] = useState("");
  const [rentAmount, setRentAmount] = useState("");
  const [dueDate, setDueDate] = useState("");
  const [securityDeposit, setSecurityDeposit] = useState("");

  // Expanded lease
  const [expandedLease, setExpandedLease] = useState(null);

  const { writeContract, data: txHash } = useWriteContract();
  const { isLoading } = useWaitForTransactionReceipt({ hash: txHash });

  const handleCreateLease = (e) => {
    e.preventDefault();
    const dueDateTs = Math.floor(new Date(dueDate).getTime() / 1000);

    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "createLease",
        args: [
          BigInt(propertyId),
          tenantAddr,
          parseEther(rentAmount),
          BigInt(dueDateTs),
          parseEther(securityDeposit || "0"),
        ],
      },
      {
        onSuccess: () => {
          toast.success("Lease created!");
          setPropertyId("");
          setTenantAddr("");
          setRentAmount("");
          setDueDate("");
          setSecurityDeposit("");
          setTimeout(() => {
            refetchLandlord();
            refetchTenant();
          }, 2000);
        },
        onError: (err) =>
          toast.error(err.shortMessage || "Lease creation failed"),
      },
    );
  };

  const handleConfirmLease = (lease) => {
    const deposit = lease.securityDeposit || 0n;
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "confirmLease",
        args: [lease.leaseId],
        value: deposit,
      },
      {
        onSuccess: () => {
          toast.success("Lease confirmed!");
          setTimeout(() => refetchTenant(), 2000);
        },
        onError: (err) =>
          toast.error(err.shortMessage || "Confirmation failed"),
      },
    );
  };

  const handlePayRent = (lease) => {
    writeContract(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "payRent",
        args: [lease.leaseId],
        value: lease.rentAmount,
      },
      {
        onSuccess: () => {
          toast.success("Rent paid!");
          setTimeout(() => refetchTenant(), 2000);
        },
        onError: (err) => toast.error(err.shortMessage || "Payment failed"),
      },
    );
  };

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 text-lg">
          Connect your wallet to manage leases.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-8">Leases</h1>

      {/* Create Lease Form (Landlord only) */}
      {isLandlord && (
        <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-8">
          <h2 className="text-lg font-semibold text-white mb-4">
            Create New Lease
          </h2>
          <form
            onSubmit={handleCreateLease}
            className="grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Property ID
              </label>
              <input
                type="number"
                min="0"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                placeholder="0"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Tenant Address
              </label>
              <input
                type="text"
                value={tenantAddr}
                onChange={(e) => setTenantAddr(e.target.value)}
                placeholder="0x..."
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Rent Amount (ETH)
              </label>
              <input
                type="text"
                value={rentAmount}
                onChange={(e) => setRentAmount(e.target.value)}
                placeholder="1.0"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Due Date
              </label>
              <input
                type="datetime-local"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-indigo-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-400 mb-1">
                Security Deposit (ETH)
              </label>
              <input
                type="text"
                value={securityDeposit}
                onChange={(e) => setSecurityDeposit(e.target.value)}
                placeholder="0.5"
                className="w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
              />
            </div>
            <div className="flex items-end">
              <button
                type="submit"
                disabled={isLoading}
                className="w-full px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isLoading ? "Creating..." : "Create Lease"}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Landlord Leases */}
      {isLandlord && landlordLeaseIds.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">
            My Leases (as Landlord)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {landlordLeaseIds.map((id) => (
              <div key={id.toString()}>
                <div
                  onClick={() =>
                    setExpandedLease(
                      expandedLease === id.toString() ? null : id.toString(),
                    )
                  }
                  className="cursor-pointer"
                >
                  <LeaseCard leaseId={id} />
                </div>
                {expandedLease === id.toString() && (
                  <LeaseDetails leaseId={id} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tenant Leases */}
      {isTenant && tenantLeaseIds.length > 0 && (
        <div className="mb-8">
          <h2 className="text-xl font-semibold text-white mb-4">
            My Leases (as Tenant)
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {tenantLeaseIds.map((id) => (
              <div key={id.toString()}>
                <div
                  onClick={() =>
                    setExpandedLease(
                      expandedLease === id.toString() ? null : id.toString(),
                    )
                  }
                  className="cursor-pointer"
                >
                  <LeaseCard
                    leaseId={id}
                    actions={(lease) => (
                      <>
                        {!lease.confirmed && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleConfirmLease(lease);
                            }}
                            className="px-4 py-2 text-sm bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                          >
                            Confirm Lease
                          </button>
                        )}
                        {lease.active && lease.confirmed && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handlePayRent(lease);
                            }}
                            className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors"
                          >
                            Pay Rent
                          </button>
                        )}
                      </>
                    )}
                  />
                </div>
                {expandedLease === id.toString() && (
                  <LeaseDetails leaseId={id} />
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {landlordLeaseIds.length === 0 && tenantLeaseIds.length === 0 && (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-4">📝</p>
          <p>
            No leases found.{" "}
            {isLandlord
              ? "Create your first lease above!"
              : "You have no leases yet."}
          </p>
        </div>
      )}
    </div>
  );
}
