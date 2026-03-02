import { usePayment } from "../hooks/useContracts.js";
import { formatETH, formatDate } from "../utils/helpers.js";
import StatusBadge from "./StatusBadge.jsx";

/**
 * Single row in the payment history table.
 */
function PaymentRow({ paymentId }) {
  const { payment } = usePayment(paymentId);

  if (!payment) return null;

  return (
    <tr className="border-b border-gray-700/50">
      <td className="px-4 py-3 text-sm text-gray-300">
        #{payment.paymentId?.toString()}
      </td>
      <td className="px-4 py-3 text-sm text-gray-300">
        {formatETH(payment.amount)} ETH
      </td>
      <td className="px-4 py-3 text-sm text-gray-300">
        {formatDate(payment.timestamp)}
      </td>
      <td className="px-4 py-3">
        <StatusBadge status={payment.released ? "Paid" : "Pending"} />
      </td>
    </tr>
  );
}

/**
 * Payment history table for a lease.
 */
export default function PaymentHistory({ paymentIds }) {
  if (!paymentIds || paymentIds.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        No payments recorded yet.
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b border-gray-700">
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              ID
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Amount
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Date
            </th>
            <th className="px-4 py-3 text-left text-xs font-medium text-gray-400 uppercase tracking-wider">
              Status
            </th>
          </tr>
        </thead>
        <tbody>
          {paymentIds.map((id) => (
            <PaymentRow key={id.toString()} paymentId={id} />
          ))}
        </tbody>
      </table>
    </div>
  );
}
