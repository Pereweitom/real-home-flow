import { formatEther, parseEther } from "viem";

/**
 * Format a BigInt wei value to a readable ETH string.
 */
export function formatETH(wei) {
  if (!wei) return "0";
  return parseFloat(formatEther(wei)).toFixed(4);
}

/**
 * Convert ETH string to wei BigInt.
 */
export function toWei(eth) {
  return parseEther(eth.toString());
}

/**
 * Shorten an Ethereum address for display.
 */
export function shortenAddress(address) {
  if (!address) return "";
  return `${address.slice(0, 6)}...${address.slice(-4)}`;
}

/**
 * Format a Unix timestamp to a readable date string.
 */
export function formatDate(timestamp) {
  if (!timestamp) return "N/A";
  const ts = typeof timestamp === "bigint" ? Number(timestamp) : timestamp;
  return new Date(ts * 1000).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Status badge color classes for different states.
 */
export const STATUS_COLORS = {
  Paid: "bg-green-500/20 text-green-400 border-green-500/30",
  Pending: "bg-yellow-500/20 text-yellow-400 border-yellow-500/30",
  Disputed: "bg-red-500/20 text-red-400 border-red-500/30",
  Resolved: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  Active: "bg-green-500/20 text-green-400 border-green-500/30",
  Inactive: "bg-gray-500/20 text-gray-400 border-gray-500/30",
  Confirmed: "bg-indigo-500/20 text-indigo-400 border-indigo-500/30",
};
