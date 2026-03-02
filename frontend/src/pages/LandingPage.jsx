import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { Link } from "react-router-dom";

/**
 * Landing page with project description and connect wallet prompt.
 */
export default function LandingPage() {
  const { isConnected } = useAccount();

  return (
    <div className="min-h-[calc(100vh-4rem)] flex flex-col">
      {/* Hero */}
      <section className="flex-1 flex items-center justify-center px-4">
        <div className="max-w-3xl text-center">
          <div className="text-6xl mb-6">🏠</div>
          <h1 className="text-4xl md:text-5xl font-bold mb-6 bg-gradient-to-r from-indigo-400 via-purple-400 to-pink-400 bg-clip-text text-transparent">
            On-Chain Rent &amp; Tenant Management DAO
          </h1>
          <p className="text-lg text-gray-400 mb-8 max-w-xl mx-auto">
            A decentralized platform for managing rental properties, lease
            agreements, escrow payments, maintenance requests, and dispute
            resolution — all powered by smart contracts and DAO governance.
          </p>

          {!isConnected ? (
            <div className="flex justify-center">
              <ConnectButton label="Connect Wallet to Get Started" />
            </div>
          ) : (
            <Link
              to="/dashboard"
              className="inline-flex items-center px-6 py-3 bg-indigo-600 text-white rounded-xl hover:bg-indigo-700 transition-colors font-medium"
            >
              Go to Dashboard →
            </Link>
          )}
        </div>
      </section>

      {/* Features Grid */}
      <section className="max-w-6xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[
            {
              icon: "🏘️",
              title: "Property Management",
              desc: "Register properties with IPFS metadata and manage listings on-chain.",
            },
            {
              icon: "📝",
              title: "Smart Leases",
              desc: "Create and confirm lease agreements with automatic role assignment.",
            },
            {
              icon: "💰",
              title: "Escrow Payments",
              desc: "Rent payments held securely in smart contract escrow until release.",
            },
            {
              icon: "🔧",
              title: "Maintenance Tracking",
              desc: "Submit, resolve, and approve maintenance requests transparently.",
            },
            {
              icon: "⚖️",
              title: "DAO Dispute Resolution",
              desc: "Token-weighted voting to resolve disputes between landlords and tenants.",
            },
            {
              icon: "🔗",
              title: "Fully On-Chain",
              desc: "All actions recorded on blockchain with event-driven UI updates.",
            },
          ].map(({ icon, title, desc }) => (
            <div
              key={title}
              className="bg-gray-800/50 rounded-xl p-6 border border-gray-700/50 hover:border-indigo-500/30 transition-colors"
            >
              <div className="text-3xl mb-3">{icon}</div>
              <h3 className="text-lg font-semibold text-white mb-2">{title}</h3>
              <p className="text-sm text-gray-400">{desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
