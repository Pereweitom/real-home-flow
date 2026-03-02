import { useMaintenanceRequest } from "../hooks/useContracts.js";
import StatusBadge from "./StatusBadge.jsx";

/**
 * Single maintenance request card.
 */
function RequestCard({
  requestId,
  isLandlord,
  isTenant,
  onResolve,
  onApprove,
}) {
  const { request } = useMaintenanceRequest(requestId);

  if (!request) return null;

  const getStatus = () => {
    if (request.approved) return "Resolved";
    if (request.resolved) return "Pending"; // Awaiting tenant approval
    return "Active"; // Needs landlord attention
  };

  return (
    <div className="bg-gray-800 rounded-xl p-5 border border-gray-700">
      <div className="flex items-start justify-between mb-3">
        <h4 className="text-sm font-semibold text-white">
          Request #{request.requestId?.toString()}
        </h4>
        <StatusBadge status={getStatus()} />
      </div>

      <p className="text-sm text-gray-300 mb-4">{request.description}</p>

      <div className="flex gap-2">
        {isLandlord && !request.resolved && (
          <button
            onClick={() => onResolve(requestId)}
            className="px-3 py-1.5 text-xs bg-blue-500/20 text-blue-400 rounded-lg border border-blue-500/30 hover:bg-blue-500/30 transition-colors"
          >
            Mark Resolved
          </button>
        )}
        {isTenant && request.resolved && !request.approved && (
          <button
            onClick={() => onApprove(requestId)}
            className="px-3 py-1.5 text-xs bg-green-500/20 text-green-400 rounded-lg border border-green-500/30 hover:bg-green-500/30 transition-colors"
          >
            Approve Resolution
          </button>
        )}
      </div>
    </div>
  );
}

/**
 * Maintenance board showing all requests for a lease.
 */
export default function MaintenanceBoard({
  requestIds,
  isLandlord,
  isTenant,
  onResolve,
  onApprove,
}) {
  if (!requestIds || requestIds.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No maintenance requests.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
      {requestIds.map((id) => (
        <RequestCard
          key={id.toString()}
          requestId={id}
          isLandlord={isLandlord}
          isTenant={isTenant}
          onResolve={onResolve}
          onApprove={onApprove}
        />
      ))}
    </div>
  );
}
