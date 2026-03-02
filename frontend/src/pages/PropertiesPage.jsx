import { useState } from "react";
import { useWriteContract, useWaitForTransactionReceipt } from "wagmi";
import { RENT_DAO_ADDRESS, RENT_DAO_ABI } from "../utils/contracts.js";
import { useRole } from "../hooks/useRole.js";
import { useLandlordProperties } from "../hooks/useContracts.js";
import PropertyCard from "../components/PropertyCard.jsx";
import toast from "react-hot-toast";

/**
 * Properties page — register and manage properties (landlord only).
 */
export default function PropertiesPage() {
  const { isConnected } = useRole();
  const { propertyIds, refetchIds } = useLandlordProperties();
  const [metadataURI, setMetadataURI] = useState("");

  const { writeContract: registerProperty, data: regHash } = useWriteContract();
  const { isLoading: isRegistering } = useWaitForTransactionReceipt({
    hash: regHash,
  });

  const { writeContract: deactivateProperty, data: deactHash } =
    useWriteContract();
  const { isLoading: isDeactivating } = useWaitForTransactionReceipt({
    hash: deactHash,
  });

  const handleRegister = (e) => {
    e.preventDefault();
    if (!metadataURI.trim()) {
      toast.error("Metadata URI is required");
      return;
    }
    registerProperty(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "registerProperty",
        args: [metadataURI],
      },
      {
        onSuccess: () => {
          toast.success("Property registered!");
          setMetadataURI("");
          setTimeout(() => refetchIds(), 2000);
        },
        onError: (err) =>
          toast.error(err.shortMessage || "Registration failed"),
      },
    );
  };

  const handleDeactivate = (propertyId) => {
    deactivateProperty(
      {
        address: RENT_DAO_ADDRESS,
        abi: RENT_DAO_ABI,
        functionName: "deactivateProperty",
        args: [BigInt(propertyId)],
      },
      {
        onSuccess: () => {
          toast.success("Property deactivated");
          setTimeout(() => refetchIds(), 2000);
        },
        onError: (err) =>
          toast.error(err.shortMessage || "Deactivation failed"),
      },
    );
  };

  if (!isConnected) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <p className="text-gray-400 text-lg">
          Connect your wallet to manage properties.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold text-white mb-8">Properties</h1>

      {/* Register Form */}
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 mb-8">
        <h2 className="text-lg font-semibold text-white mb-4">
          Register New Property
        </h2>
        <form
          onSubmit={handleRegister}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={metadataURI}
            onChange={(e) => setMetadataURI(e.target.value)}
            placeholder="ipfs://... (metadata URI)"
            className="flex-1 px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
          />
          <button
            type="submit"
            disabled={isRegistering}
            className="px-6 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap"
          >
            {isRegistering ? "Registering..." : "Register Property"}
          </button>
        </form>
        <p className="text-xs text-gray-500 mt-2">
          Enter an IPFS URI or any metadata URI describing the property.
        </p>
      </div>

      {/* Property List */}
      {propertyIds.length === 0 ? (
        <div className="text-center py-16 text-gray-500">
          <p className="text-4xl mb-4">🏠</p>
          <p>
            No properties registered yet. Register your first property above!
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {propertyIds.map((id) => (
            <PropertyCard
              key={id.toString()}
              propertyId={id}
              onDeactivate={handleDeactivate}
            />
          ))}
        </div>
      )}
    </div>
  );
}
