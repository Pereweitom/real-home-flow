import { getDefaultConfig } from "@rainbow-me/rainbowkit";
import { http } from "wagmi";
import { hardhat } from "wagmi/chains";

/**
 * Wagmi + RainbowKit configuration for local Hardhat network.
 */
export const config = getDefaultConfig({
  appName: "RentDAO",
  projectId: "rent-dao-local-dev", // WalletConnect project ID - use a real one in production
  chains: [hardhat],
  transports: {
    [hardhat.id]: http("http://127.0.0.1:8545"),
  },
});
