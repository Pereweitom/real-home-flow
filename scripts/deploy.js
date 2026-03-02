const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer, landlord, tenant] = await hre.ethers.getSigners();

  console.log("=".repeat(60));
  console.log("  On-Chain Rent & Tenant Management DAO - Deployment");
  console.log("=".repeat(60));
  console.log(`Deployer: ${deployer.address}`);
  console.log();

  // ─── 1. Deploy GovernanceToken ───
  console.log("1. Deploying GovernanceToken...");
  const GovernanceToken = await hre.ethers.getContractFactory(
    "GovernanceToken",
  );
  const governanceToken = await GovernanceToken.deploy(deployer.address);
  await governanceToken.waitForDeployment();
  const tokenAddress = await governanceToken.getAddress();
  console.log(`   GovernanceToken deployed at: ${tokenAddress}`);

  // ─── 2. Deploy RentDAO ───
  console.log("2. Deploying RentDAO...");
  const RentDAO = await hre.ethers.getContractFactory("RentDAO");
  const rentDAO = await RentDAO.deploy(tokenAddress);
  await rentDAO.waitForDeployment();
  const rentDAOAddress = await rentDAO.getAddress();
  console.log(`   RentDAO deployed at: ${rentDAOAddress}`);

  // ─── 3. Transfer token ownership to RentDAO (so it can distribute tokens) ───
  console.log("3. Transferring GovernanceToken ownership to RentDAO...");
  const tx = await governanceToken.transferOwnership(rentDAOAddress);
  await tx.wait();
  console.log("   Ownership transferred.");

  // ─── 4. Distribute tokens to test accounts ───
  console.log("4. Distributing governance tokens to test accounts...");
  if (landlord) {
    const tx1 = await governanceToken.transfer(
      landlord.address,
      hre.ethers.parseEther("1000"),
    );
    await tx1.wait();
    console.log(`   Sent 1000 RDAO to landlord: ${landlord.address}`);
  }
  if (tenant) {
    const tx2 = await governanceToken.transfer(
      tenant.address,
      hre.ethers.parseEther("1000"),
    );
    await tx2.wait();
    console.log(`   Sent 1000 RDAO to tenant: ${tenant.address}`);
  }

  // ─── 5. Set short voting period for local testing ───
  console.log("5. Setting voting period to 60 seconds for testing...");
  const txVp = await rentDAO.setVotingPeriod(60);
  await txVp.wait();
  console.log("   Voting period set to 60s.");

  // ─── 6. Export deployment info for frontend ───
  console.log("6. Exporting deployment info...");

  const deploymentInfo = {
    network: hre.network.name,
    chainId: 31337,
    contracts: {
      GovernanceToken: {
        address: tokenAddress,
      },
      RentDAO: {
        address: rentDAOAddress,
      },
    },
    deployer: deployer.address,
    deployedAt: new Date().toISOString(),
  };

  // Write deployment addresses
  const deploymentsDir = path.join(
    __dirname,
    "..",
    "frontend",
    "src",
    "contracts",
  );
  if (!fs.existsSync(deploymentsDir)) {
    fs.mkdirSync(deploymentsDir, { recursive: true });
  }

  fs.writeFileSync(
    path.join(deploymentsDir, "deployments.json"),
    JSON.stringify(deploymentInfo, null, 2),
  );

  // Copy ABIs
  const artifactsDir = path.join(__dirname, "..", "artifacts", "contracts");

  const rentDAOAbi = JSON.parse(
    fs.readFileSync(
      path.join(artifactsDir, "RentDAO.sol", "RentDAO.json"),
      "utf8",
    ),
  ).abi;

  const tokenAbi = JSON.parse(
    fs.readFileSync(
      path.join(artifactsDir, "GovernanceToken.sol", "GovernanceToken.json"),
      "utf8",
    ),
  ).abi;

  fs.writeFileSync(
    path.join(deploymentsDir, "RentDAO.json"),
    JSON.stringify({ abi: rentDAOAbi, address: rentDAOAddress }, null, 2),
  );

  fs.writeFileSync(
    path.join(deploymentsDir, "GovernanceToken.json"),
    JSON.stringify({ abi: tokenAbi, address: tokenAddress }, null, 2),
  );

  console.log(`   Deployment info written to frontend/src/contracts/`);

  console.log();
  console.log("=".repeat(60));
  console.log("  Deployment Complete!");
  console.log("=".repeat(60));
  console.log();
  console.log("Addresses:");
  console.log(`  GovernanceToken: ${tokenAddress}`);
  console.log(`  RentDAO:         ${rentDAOAddress}`);
  console.log();
  console.log("Next steps:");
  console.log("  1. cd frontend && npm install && npm run dev");
  console.log(
    "  2. Connect MetaMask to http://localhost:8545 (Chain ID: 31337)",
  );
  console.log("  3. Import test account private keys from Hardhat node output");
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
