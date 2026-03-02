# 🏠 On-Chain Rent & Tenant Management DAO

A fully decentralized rent management platform built with Solidity, Hardhat, React, Wagmi, and RainbowKit. Manage properties, leases, escrow payments, maintenance requests, and DAO dispute resolution — all on-chain.

---

## 🏗 Tech Stack

| Layer           | Technology                              |
| --------------- | --------------------------------------- |
| Smart Contracts | Solidity ^0.8.20, OpenZeppelin          |
| Dev Framework   | Hardhat                                 |
| Frontend        | React (Vite), TailwindCSS               |
| Web3            | Wagmi, Viem, RainbowKit                 |
| Governance      | ERC20 GovernanceToken (RDAO)            |
| Blockchain      | Local Hardhat Network (Chain ID: 31337) |

---

## 📂 Project Structure

```
real-home-flow/
├── contracts/
│   ├── GovernanceToken.sol    # ERC20 governance token for dispute voting
│   └── RentDAO.sol            # Main contract: properties, leases, escrow, disputes
├── scripts/
│   └── deploy.js              # Deployment script with ABI export
├── test/
│   └── RentDAO.test.js        # Hardhat tests
├── frontend/
│   └── src/
│       ├── components/        # Reusable UI components
│       ├── pages/             # Route pages
│       ├── hooks/             # Custom React hooks
│       ├── utils/             # Config & helpers
│       └── contracts/         # Auto-generated ABIs & addresses
├── hardhat.config.js
├── package.json
└── README.md
```

---

## 🛠 Setup Instructions

### Prerequisites

- **Node.js** v18+ and npm
- **MetaMask** browser extension

### 1. Install Root Dependencies

```bash
cd real-home-flow
npm install
```

### 2. Compile Smart Contracts

```bash
npx hardhat compile
```

### 3. Run Tests

```bash
npx hardhat test
```

### 4. Start Local Blockchain

Open a terminal and keep it running:

```bash
npx hardhat node
```

This starts a local Ethereum node at `http://127.0.0.1:8545` with 20 pre-funded accounts. **Copy the private keys** displayed — you'll import them into MetaMask.

### 5. Deploy Contracts

In a **new terminal**:

```bash
npx hardhat run scripts/deploy.js --network localhost
```

This will:

- Deploy GovernanceToken and RentDAO contracts
- Transfer ownership of the token to the DAO
- Distribute test tokens to accounts #1 (landlord) and #2 (tenant)
- Set voting period to 60 seconds for testing
- Export ABIs and addresses to `frontend/src/contracts/`

### 6. Start Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 7. Connect MetaMask

1. Open MetaMask → Settings → Networks → Add Network
2. Add a custom network:
   - **Network Name:** Hardhat Local
   - **RPC URL:** `http://127.0.0.1:8545`
   - **Chain ID:** `31337`
   - **Currency Symbol:** `ETH`
3. Import test accounts using private keys from step 4:
   - **Account #0** (Deployer): Has RDAO tokens
   - **Account #1** (Landlord): Has 1000 RDAO + 10000 ETH
   - **Account #2** (Tenant): Has 1000 RDAO + 10000 ETH

---

## 🚀 Demo Flow (MVP)

### Full Working Flow:

1. **Landlord registers property**

   - Switch MetaMask to Account #1
   - Go to Properties → Enter metadata URI → Register

2. **Landlord creates lease**

   - Go to Leases → Fill in Property ID (0), Tenant address (Account #2), rent amount, due date
   - Click Create Lease

3. **Tenant confirms lease**

   - Switch MetaMask to Account #2
   - Go to Leases → Click "Confirm Lease" (sends security deposit)

4. **Tenant pays rent**

   - Click "Pay Rent" on the confirmed lease
   - Payment auto-releases to landlord (no dispute)

5. **Tenant creates maintenance request**

   - Go to Maintenance → Select lease → Describe issue → Submit

6. **Landlord resolves maintenance**

   - Switch to Account #1
   - Go to Maintenance → Click "Mark Resolved"

7. **Tenant approves resolution**

   - Switch to Account #2
   - Click "Approve Resolution"

8. **Tenant raises dispute**

   - Go to Disputes → Click "Raise Dispute" on a lease

9. **Token holders vote**

   - Any account with RDAO tokens can vote
   - Select Landlord / Tenant / Split → Submit Vote

10. **Execute decision**
    - After voting period (60s in test mode) → Click "Execute Decision"
    - Funds are distributed based on majority vote

---

## 🧩 Smart Contract Features

### Property Management

- `registerProperty(metadataURI)` — Register property, become landlord
- `deactivateProperty(propertyId)` — Deactivate a property

### Lease System

- `createLease(propertyId, tenant, rentAmount, dueDate, securityDeposit)`
- `confirmLease(leaseId)` — Tenant confirms and pays deposit

### Escrow Payments

- `payRent(leaseId)` — Pay exact rent, held in escrow
- Auto-release if no dispute; held if dispute active
- `withdrawEscrow(leaseId)` — Landlord withdraws after due date

### Maintenance

- `createMaintenanceRequest(leaseId, description)`
- `markResolved(requestId)` — Landlord marks resolved
- `approveResolution(requestId)` — Tenant approves

### DAO Dispute Resolution

- `raiseDispute(leaseId)` — Freeze escrow, create proposal
- `vote(disputeId, choice)` — Token-weighted voting (1=Landlord, 2=Tenant, 3=Split)
- `executeDecision(disputeId)` — Execute after voting period

---

## 📜 Events

All actions emit indexed events for frontend indexing:

| Event                 | Trigger                   |
| --------------------- | ------------------------- |
| `PropertyRegistered`  | New property registered   |
| `PropertyDeactivated` | Property deactivated      |
| `LeaseCreated`        | New lease created         |
| `LeaseConfirmed`      | Tenant confirms lease     |
| `RentPaid`            | Rent payment received     |
| `RentReleased`        | Rent released to landlord |
| `MaintenanceCreated`  | New maintenance request   |
| `MaintenanceResolved` | Request marked resolved   |
| `MaintenanceApproved` | Resolution approved       |
| `DisputeRaised`       | New dispute created       |
| `VoteCast`            | Vote submitted            |
| `DecisionExecuted`    | Dispute decision executed |

---

## 🔐 Security

- **ReentrancyGuard** on all payment functions
- **Access control** via modifiers (`onlyLandlord`, `onlyPropertyOwner`, etc.)
- **Role mapping** assigned automatically on property/lease creation
- **Input validation** with `require()` statements
- **Escrow pattern** — funds held in contract, not direct transfers

---

## 🧪 Tests

Run the test suite:

```bash
npx hardhat test
```

Tests cover:

- ✅ Property registration & deactivation
- ✅ Lease creation & confirmation
- ✅ Rent payment & auto-release
- ✅ Maintenance request lifecycle
- ✅ Dispute voting & execution
- ✅ Access control validation

---

## 📋 Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable               | Description                                |
| ---------------------- | ------------------------------------------ |
| `DEPLOYER_PRIVATE_KEY` | Private key for testnet/mainnet deployment |
| `ETHERSCAN_API_KEY`    | For contract verification                  |
| `RPC_URL`              | RPC endpoint (default: localhost)          |

---

## 📄 License

MIT
