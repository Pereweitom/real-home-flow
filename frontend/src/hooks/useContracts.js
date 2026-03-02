import { useReadContract, useAccount } from "wagmi";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";

/**
 * Hook to fetch all properties owned by the connected landlord.
 */
export function useLandlordProperties() {
  const { address } = useAccount();

  const { data: propertyIds, refetch: refetchIds } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "getLandlordProperties",
    args: [address],
    query: { enabled: !!address },
  });

  return { propertyIds: propertyIds || [], refetchIds };
}

/**
 * Hook to fetch a single property by ID.
 */
export function useProperty(propertyId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "properties",
    args: [propertyId !== undefined ? BigInt(propertyId) : 0n],
    query: { enabled: propertyId !== undefined },
  });

  // Solidity struct returns as array
  const property = data
    ? {
        id: data[0],
        landlord: data[1],
        metadataURI: data[2],
        active: data[3],
      }
    : null;

  return { property, refetch };
}

/**
 * Hook to fetch all leases for a landlord.
 */
export function useLandlordLeases() {
  const { address } = useAccount();

  const { data: leaseIds, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "getLandlordLeases",
    args: [address],
    query: { enabled: !!address },
  });

  return { leaseIds: leaseIds || [], refetch };
}

/**
 * Hook to fetch all leases for a tenant.
 */
export function useTenantLeases() {
  const { address } = useAccount();

  const { data: leaseIds, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "getTenantLeases",
    args: [address],
    query: { enabled: !!address },
  });

  return { leaseIds: leaseIds || [], refetch };
}

/**
 * Hook to fetch a single lease by ID.
 */
export function useLease(leaseId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "leases",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined },
  });

  const lease = data
    ? {
        leaseId: data[0],
        propertyId: data[1],
        landlord: data[2],
        tenant: data[3],
        rentAmount: data[4],
        dueDate: data[5],
        securityDeposit: data[6],
        active: data[7],
        confirmed: data[8],
      }
    : null;

  return { lease, refetch };
}

/**
 * Hook to fetch payment IDs for a lease.
 */
export function useLeasePayments(leaseId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "getLeasePayments",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined },
  });

  return { paymentIds: data || [], refetch };
}

/**
 * Hook to fetch a single payment by ID.
 */
export function usePayment(paymentId) {
  const { data } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "payments",
    args: [paymentId !== undefined ? BigInt(paymentId) : 0n],
    query: { enabled: paymentId !== undefined },
  });

  const payment = data
    ? {
        paymentId: data[0],
        leaseId: data[1],
        amount: data[2],
        timestamp: data[3],
        released: data[4],
        payer: data[5],
      }
    : null;

  return { payment };
}

/**
 * Hook to fetch maintenance request IDs for a lease.
 */
export function useLeaseMaintenanceRequests(leaseId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "getLeaseMaintenanceRequests",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined },
  });

  return { requestIds: data || [], refetch };
}

/**
 * Hook to fetch a single maintenance request by ID.
 */
export function useMaintenanceRequest(requestId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "maintenanceRequests",
    args: [requestId !== undefined ? BigInt(requestId) : 0n],
    query: { enabled: requestId !== undefined },
  });

  const request = data
    ? {
        requestId: data[0],
        leaseId: data[1],
        description: data[2],
        resolved: data[3],
        approved: data[4],
        tenant: data[5],
      }
    : null;

  return { request, refetch };
}

/**
 * Hook to check if a lease has an active dispute.
 */
export function useLeaseDispute(leaseId) {
  const { data: hasDispute } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "leaseHasDispute",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined },
  });

  const { data: disputeId } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "leaseDisputeId",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined && !!hasDispute },
  });

  return { hasDispute: !!hasDispute, disputeId };
}

/**
 * Hook to fetch a dispute by ID.
 */
export function useDispute(disputeId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "disputes",
    args: [disputeId !== undefined ? BigInt(disputeId) : 0n],
    query: { enabled: disputeId !== undefined },
  });

  const dispute = data
    ? {
        disputeId: data[0],
        leaseId: data[1],
        raisedBy: data[2],
        createdAt: data[3],
        executed: data[4],
        votesLandlord: data[5],
        votesTenant: data[6],
        votesSplit: data[7],
        totalEscrow: data[8],
      }
    : null;

  return { dispute, refetch };
}

/**
 * Hook to fetch escrow balance for a lease.
 */
export function useLeaseEscrow(leaseId) {
  const { data, refetch } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "leaseEscrow",
    args: [leaseId !== undefined ? BigInt(leaseId) : 0n],
    query: { enabled: leaseId !== undefined },
  });

  return { escrow: data || 0n, refetch };
}
