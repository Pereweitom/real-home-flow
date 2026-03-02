import { useProperty } from "../hooks/useContracts.js";
import StatusBadge from "./StatusBadge.jsx";
import { shortenAddress } from "../utils/helpers.js";

/**
 * Card displaying property information.
 */
export default function PropertyCard({ propertyId, onDeactivate }) {
  const { property } = useProperty(propertyId);

  if (!property) {
    return (
      <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 animate-pulse">
        <div className="h-4 bg-gray-700 rounded w-3/4 mb-4"></div>
        <div className="h-4 bg-gray-700 rounded w-1/2"></div>
      </div>
    );
  }

  return (
    <div className="bg-gray-800 rounded-xl p-6 border border-gray-700 hover:border-indigo-500/50 transition-colors">
      <div className="flex items-start justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-white">
            Property #{property.id?.toString()}
          </h3>
          <p className="text-sm text-gray-400 mt-1">
            Owner: {shortenAddress(property.landlord)}
          </p>
        </div>
        <StatusBadge status={property.active ? "Active" : "Inactive"} />
      </div>

      <div className="mb-4">
        <p className="text-sm text-gray-400">Metadata URI:</p>
        <p className="text-sm text-indigo-400 break-all">
          {property.metadataURI}
        </p>
      </div>

      {property.active && onDeactivate && (
        <button
          onClick={() => onDeactivate(propertyId)}
          className="mt-2 px-4 py-2 text-sm bg-red-500/20 text-red-400 rounded-lg border border-red-500/30 hover:bg-red-500/30 transition-colors"
        >
          Deactivate
        </button>
      )}
    </div>
  );
}
