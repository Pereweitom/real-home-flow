const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("RentDAO", function () {
  let governanceToken, rentDAO;
  let deployer, landlord, tenant, voter1, voter2;

  const RENT_AMOUNT = ethers.parseEther("1");
  const SECURITY_DEPOSIT = ethers.parseEther("0.5");
  const METADATA_URI = "ipfs://QmExamplePropertyMetadata";

  beforeEach(async function () {
    [deployer, landlord, tenant, voter1, voter2] = await ethers.getSigners();

    // Deploy GovernanceToken
    const GovernanceToken = await ethers.getContractFactory("GovernanceToken");
    governanceToken = await GovernanceToken.deploy(deployer.address);
    await governanceToken.waitForDeployment();

    // Deploy RentDAO
    const RentDAO = await ethers.getContractFactory("RentDAO");
    rentDAO = await RentDAO.deploy(await governanceToken.getAddress());
    await rentDAO.waitForDeployment();

    // Distribute tokens to voters
    await governanceToken.transfer(voter1.address, ethers.parseEther("500"));
    await governanceToken.transfer(voter2.address, ethers.parseEther("500"));
    await governanceToken.transfer(landlord.address, ethers.parseEther("100"));
    await governanceToken.transfer(tenant.address, ethers.parseEther("100"));

    // Set short voting period for tests
    await rentDAO.setVotingPeriod(60); // 60 seconds
  });

  // ──────────────────────────────────────────────
  // Property Registration
  // ──────────────────────────────────────────────

  describe("Property Registration", function () {
    it("should register a property and set landlord role", async function () {
      await expect(rentDAO.connect(landlord).registerProperty(METADATA_URI))
        .to.emit(rentDAO, "PropertyRegistered")
        .withArgs(0, landlord.address, METADATA_URI);

      const property = await rentDAO.properties(0);
      expect(property.landlord).to.equal(landlord.address);
      expect(property.metadataURI).to.equal(METADATA_URI);
      expect(property.active).to.be.true;
      expect(await rentDAO.isLandlord(landlord.address)).to.be.true;
    });

    it("should reject empty metadata URI", async function () {
      await expect(
        rentDAO.connect(landlord).registerProperty(""),
      ).to.be.revertedWith("Metadata URI required");
    });

    it("should deactivate a property", async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
      await expect(rentDAO.connect(landlord).deactivateProperty(0))
        .to.emit(rentDAO, "PropertyDeactivated")
        .withArgs(0);

      const property = await rentDAO.properties(0);
      expect(property.active).to.be.false;
    });

    it("should reject deactivation by non-owner", async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
      await expect(
        rentDAO.connect(tenant).deactivateProperty(0),
      ).to.be.revertedWith("Not property owner");
    });
  });

  // ──────────────────────────────────────────────
  // Lease Creation
  // ──────────────────────────────────────────────

  describe("Lease Creation", function () {
    beforeEach(async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
    });

    it("should create a lease", async function () {
      const dueDate = Math.floor(Date.now() / 1000) + 86400; // 1 day from now

      await expect(
        rentDAO
          .connect(landlord)
          .createLease(
            0,
            tenant.address,
            RENT_AMOUNT,
            dueDate,
            SECURITY_DEPOSIT,
          ),
      )
        .to.emit(rentDAO, "LeaseCreated")
        .withArgs(0, 0, landlord.address, tenant.address);

      const lease = await rentDAO.leases(0);
      expect(lease.landlord).to.equal(landlord.address);
      expect(lease.tenant).to.equal(tenant.address);
      expect(lease.rentAmount).to.equal(RENT_AMOUNT);
      expect(lease.active).to.be.false; // Not yet confirmed
      expect(await rentDAO.isTenant(tenant.address)).to.be.true;
    });

    it("should reject lease on inactive property", async function () {
      await rentDAO.connect(landlord).deactivateProperty(0);
      const dueDate = Math.floor(Date.now() / 1000) + 86400;

      await expect(
        rentDAO
          .connect(landlord)
          .createLease(
            0,
            tenant.address,
            RENT_AMOUNT,
            dueDate,
            SECURITY_DEPOSIT,
          ),
      ).to.be.revertedWith("Property not active");
    });

    it("should allow tenant to confirm lease with security deposit", async function () {
      const dueDate = Math.floor(Date.now() / 1000) + 86400;
      await rentDAO
        .connect(landlord)
        .createLease(0, tenant.address, RENT_AMOUNT, dueDate, SECURITY_DEPOSIT);

      await expect(
        rentDAO.connect(tenant).confirmLease(0, { value: SECURITY_DEPOSIT }),
      )
        .to.emit(rentDAO, "LeaseConfirmed")
        .withArgs(0, tenant.address);

      const lease = await rentDAO.leases(0);
      expect(lease.confirmed).to.be.true;
      expect(lease.active).to.be.true;
    });
  });

  // ──────────────────────────────────────────────
  // Rent Payment
  // ──────────────────────────────────────────────

  describe("Rent Payment", function () {
    beforeEach(async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
      const dueDate = Math.floor(Date.now() / 1000) + 86400;
      await rentDAO
        .connect(landlord)
        .createLease(0, tenant.address, RENT_AMOUNT, dueDate, SECURITY_DEPOSIT);
      await rentDAO
        .connect(tenant)
        .confirmLease(0, { value: SECURITY_DEPOSIT });
    });

    it("should allow tenant to pay rent", async function () {
      await expect(rentDAO.connect(tenant).payRent(0, { value: RENT_AMOUNT }))
        .to.emit(rentDAO, "RentPaid")
        .withArgs(0, 0, tenant.address, RENT_AMOUNT);
    });

    it("should reject incorrect rent amount", async function () {
      await expect(
        rentDAO.connect(tenant).payRent(0, { value: ethers.parseEther("0.5") }),
      ).to.be.revertedWith("Must send exact rent amount");
    });

    it("should auto-release payment when no dispute", async function () {
      await expect(
        rentDAO.connect(tenant).payRent(0, { value: RENT_AMOUNT }),
      ).to.emit(rentDAO, "RentReleased");
    });
  });

  // ──────────────────────────────────────────────
  // Maintenance Requests
  // ──────────────────────────────────────────────

  describe("Maintenance Requests", function () {
    beforeEach(async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
      const dueDate = Math.floor(Date.now() / 1000) + 86400;
      await rentDAO
        .connect(landlord)
        .createLease(0, tenant.address, RENT_AMOUNT, dueDate, SECURITY_DEPOSIT);
      await rentDAO
        .connect(tenant)
        .confirmLease(0, { value: SECURITY_DEPOSIT });
    });

    it("should create a maintenance request", async function () {
      await expect(
        rentDAO
          .connect(tenant)
          .createMaintenanceRequest(0, "Broken faucet in kitchen"),
      )
        .to.emit(rentDAO, "MaintenanceCreated")
        .withArgs(0, 0, "Broken faucet in kitchen");
    });

    it("should allow landlord to resolve and tenant to approve", async function () {
      await rentDAO
        .connect(tenant)
        .createMaintenanceRequest(0, "Broken window");

      await expect(rentDAO.connect(landlord).markResolved(0))
        .to.emit(rentDAO, "MaintenanceResolved")
        .withArgs(0);

      await expect(rentDAO.connect(tenant).approveResolution(0))
        .to.emit(rentDAO, "MaintenanceApproved")
        .withArgs(0);

      const req = await rentDAO.maintenanceRequests(0);
      expect(req.resolved).to.be.true;
      expect(req.approved).to.be.true;
    });
  });

  // ──────────────────────────────────────────────
  // Dispute Voting
  // ──────────────────────────────────────────────

  describe("Dispute Voting", function () {
    beforeEach(async function () {
      await rentDAO.connect(landlord).registerProperty(METADATA_URI);
      const dueDate = Math.floor(Date.now() / 1000) + 86400;
      await rentDAO
        .connect(landlord)
        .createLease(0, tenant.address, RENT_AMOUNT, dueDate, SECURITY_DEPOSIT);
      await rentDAO
        .connect(tenant)
        .confirmLease(0, { value: SECURITY_DEPOSIT });
    });

    it("should raise a dispute", async function () {
      await expect(rentDAO.connect(tenant).raiseDispute(0))
        .to.emit(rentDAO, "DisputeRaised")
        .withArgs(0, 0, tenant.address);

      expect(await rentDAO.leaseHasDispute(0)).to.be.true;
    });

    it("should allow token holders to vote", async function () {
      await rentDAO.connect(tenant).raiseDispute(0);

      // Vote: 1 = Release to landlord
      await expect(rentDAO.connect(voter1).vote(0, 1)).to.emit(
        rentDAO,
        "VoteCast",
      );

      // Prevent double voting
      await expect(rentDAO.connect(voter1).vote(0, 2)).to.be.revertedWith(
        "Already voted",
      );
    });

    it("should execute decision after voting period", async function () {
      // Tenant pays rent (held in escrow because dispute)
      // First raise dispute so funds are held
      await rentDAO.connect(tenant).raiseDispute(0);

      // Voter1 votes for landlord (500 tokens)
      await rentDAO.connect(voter1).vote(0, 1);
      // Voter2 votes for tenant (500 tokens)
      await rentDAO.connect(voter2).vote(0, 2);
      // Landlord votes for landlord (100 tokens) - breaks tie
      await rentDAO.connect(landlord).vote(0, 1);

      // Fast-forward time past voting period
      await ethers.provider.send("evm_increaseTime", [61]);
      await ethers.provider.send("evm_mine");

      await expect(rentDAO.executeDecision(0)).to.emit(
        rentDAO,
        "DecisionExecuted",
      );
    });

    it("should reject execution before voting period ends", async function () {
      await rentDAO.connect(tenant).raiseDispute(0);

      await expect(rentDAO.executeDecision(0)).to.be.revertedWith(
        "Voting still active",
      );
    });

    it("should reject duplicate disputes", async function () {
      await rentDAO.connect(tenant).raiseDispute(0);

      await expect(
        rentDAO.connect(landlord).raiseDispute(0),
      ).to.be.revertedWith("Dispute already active");
    });
  });
});
