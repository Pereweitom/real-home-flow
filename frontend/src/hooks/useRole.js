import { useReadContract, useAccount } from "wagmi";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";

/**
 * Hook to detect the current user's role (landlord, tenant, or none).
 */
export function useRole() {
  const { address, isConnected } = useAccount();

  const { data: landlordStatus } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "isLandlord",
    args: [address],
    query: { enabled: isConnected && !!address },
  });

  const { data: tenantStatus } = useReadContract({
    address: RENT_DAO_ADDRESS,
    abi: RENT_DAO_ABI,
    functionName: "isTenant",
    args: [address],
    query: { enabled: isConnected && !!address },
  });

  return {
    isLandlord: !!landlordStatus,
    isTenant: !!tenantStatus,
    hasRole: !!landlordStatus || !!tenantStatus,
    address,
    isConnected,
  };
}
