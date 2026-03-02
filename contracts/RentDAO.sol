// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "./GovernanceToken.sol";

/**
 * @title RentDAO
 * @notice Decentralized rent & tenant management with escrow, maintenance tracking,
 *         and DAO-based dispute resolution.
 * @dev All rent payments are held in escrow inside this contract until released.
 */
contract RentDAO is ReentrancyGuard {
    // ──────────────────────────────────────────────
    // State Variables
    // ──────────────────────────────────────────────

    GovernanceToken public governanceToken;

    uint256 public nextPropertyId;
    uint256 public nextLeaseId;
    uint256 public nextPaymentId;
    uint256 public nextRequestId;
    uint256 public nextDisputeId;

    /// @notice Voting period for disputes (default 3 days, shortened for local testing)
    uint256 public votingPeriod = 1 days;

    // ──────────────────────────────────────────────
    // Role Mappings
    // ──────────────────────────────────────────────

    mapping(address => bool) public isLandlord;
    mapping(address => bool) public isTenant;

    // ──────────────────────────────────────────────
    // Structs
    // ──────────────────────────────────────────────

    struct Property {
        uint256 id;
        address landlord;
        string metadataURI;
        bool active;
    }

    struct Lease {
        uint256 leaseId;
        uint256 propertyId;
        address landlord;
        address tenant;
        uint256 rentAmount;
        uint256 dueDate;
        uint256 securityDeposit;
        bool active;
        bool confirmed;
    }

    struct Payment {
        uint256 paymentId;
        uint256 leaseId;
        uint256 amount;
        uint256 timestamp;
        bool released;
        address payer;
    }

    struct MaintenanceRequest {
        uint256 requestId;
        uint256 leaseId;
        string description;
        bool resolved;
        bool approved;
        address tenant;
    }

    /// @notice Dispute vote options
    enum VoteChoice { None, ReleaseLandlord, RefundTenant, SplitPayment }

    struct Dispute {
        uint256 disputeId;
        uint256 leaseId;
        address raisedBy;
        uint256 createdAt;
        bool executed;
        uint256 votesLandlord;   // choice 1
        uint256 votesTenant;     // choice 2
        uint256 votesSplit;      // choice 3
        uint256 totalEscrow;     // amount locked in dispute
    }

    // ──────────────────────────────────────────────
    // Storage Mappings
    // ──────────────────────────────────────────────

    mapping(uint256 => Property) public properties;
    mapping(uint256 => Lease) public leases;
    mapping(uint256 => Payment) public payments;
    mapping(uint256 => MaintenanceRequest) public maintenanceRequests;
    mapping(uint256 => Dispute) public disputes;

    /// @notice Tracks escrow balance per lease
    mapping(uint256 => uint256) public leaseEscrow;

    /// @notice Tracks whether a lease has an active dispute
    mapping(uint256 => bool) public leaseHasDispute;

    /// @notice Tracks which dispute ID is active for a lease
    mapping(uint256 => uint256) public leaseDisputeId;

    /// @notice Tracks voter participation per dispute: disputeId => voter => voted
    mapping(uint256 => mapping(address => bool)) public hasVoted;

    /// @notice All property IDs owned by a landlord
    mapping(address => uint256[]) public landlordProperties;

    /// @notice All lease IDs for a tenant
    mapping(address => uint256[]) public tenantLeases;

    /// @notice All lease IDs for a landlord
    mapping(address => uint256[]) public landlordLeases;

    /// @notice All payment IDs for a lease
    mapping(uint256 => uint256[]) public leasePayments;

    /// @notice All maintenance request IDs for a lease
    mapping(uint256 => uint256[]) public leaseMaintenanceRequests;

    // ──────────────────────────────────────────────
    // Events
    // ──────────────────────────────────────────────

    event PropertyRegistered(uint256 indexed propertyId, address indexed landlord, string metadataURI);
    event PropertyDeactivated(uint256 indexed propertyId);
    event LeaseCreated(uint256 indexed leaseId, uint256 indexed propertyId, address landlord, address tenant);
    event LeaseConfirmed(uint256 indexed leaseId, address indexed tenant);
    event RentPaid(uint256 indexed paymentId, uint256 indexed leaseId, address indexed payer, uint256 amount);
    event RentReleased(uint256 indexed paymentId, uint256 indexed leaseId, address indexed landlord, uint256 amount);
    event MaintenanceCreated(uint256 indexed requestId, uint256 indexed leaseId, string description);
    event MaintenanceResolved(uint256 indexed requestId);
    event MaintenanceApproved(uint256 indexed requestId);
    event DisputeRaised(uint256 indexed disputeId, uint256 indexed leaseId, address indexed raisedBy);
    event VoteCast(uint256 indexed disputeId, address indexed voter, uint8 choice, uint256 weight);
    event DecisionExecuted(uint256 indexed disputeId, uint8 winningChoice);

    // ──────────────────────────────────────────────
    // Modifiers
    // ──────────────────────────────────────────────

    modifier onlyLandlord() {
        require(isLandlord[msg.sender], "Not a landlord");
        _;
    }

    modifier onlyTenant() {
        require(isTenant[msg.sender], "Not a tenant");
        _;
    }

    modifier onlyPropertyOwner(uint256 propertyId) {
        require(properties[propertyId].landlord == msg.sender, "Not property owner");
        _;
    }

    modifier onlyLeaseLandlord(uint256 leaseId) {
        require(leases[leaseId].landlord == msg.sender, "Not lease landlord");
        _;
    }

    modifier onlyLeaseTenant(uint256 leaseId) {
        require(leases[leaseId].tenant == msg.sender, "Not lease tenant");
        _;
    }

    modifier leaseExists(uint256 leaseId) {
        require(leaseId < nextLeaseId, "Lease does not exist");
        _;
    }

    // ──────────────────────────────────────────────
    // Constructor
    // ──────────────────────────────────────────────

    /**
     * @param _governanceToken Address of the deployed GovernanceToken
     */
    constructor(address _governanceToken) {
        governanceToken = GovernanceToken(_governanceToken);
    }

    // ──────────────────────────────────────────────
    // Property Management
    // ──────────────────────────────────────────────

    /**
     * @notice Register a new property. Caller becomes a landlord.
     * @param metadataURI IPFS URI containing property metadata
     */
    function registerProperty(string calldata metadataURI) external {
        require(bytes(metadataURI).length > 0, "Metadata URI required");

        uint256 propertyId = nextPropertyId++;

        properties[propertyId] = Property({
            id: propertyId,
            landlord: msg.sender,
            metadataURI: metadataURI,
            active: true
        });

        // Assign landlord role
        if (!isLandlord[msg.sender]) {
            isLandlord[msg.sender] = true;
        }

        landlordProperties[msg.sender].push(propertyId);

        emit PropertyRegistered(propertyId, msg.sender, metadataURI);
    }

    /**
     * @notice Deactivate a property. Only the property owner can do this.
     * @param propertyId ID of the property to deactivate
     */
    function deactivateProperty(uint256 propertyId) external onlyPropertyOwner(propertyId) {
        require(properties[propertyId].active, "Already deactivated");
        properties[propertyId].active = false;
        emit PropertyDeactivated(propertyId);
    }

    // ──────────────────────────────────────────────
    // Lease Management
    // ──────────────────────────────────────────────

    /**
     * @notice Create a lease agreement for a property.
     * @param propertyId Property to lease
     * @param tenant Tenant address
     * @param rentAmount Monthly rent in wei
     * @param dueDate Timestamp when first rent is due
     * @param securityDeposit Security deposit in wei
     */
    function createLease(
        uint256 propertyId,
        address tenant,
        uint256 rentAmount,
        uint256 dueDate,
        uint256 securityDeposit
    ) external onlyPropertyOwner(propertyId) {
        require(properties[propertyId].active, "Property not active");
        require(tenant != address(0), "Invalid tenant address");
        require(tenant != msg.sender, "Landlord cannot be tenant");
        require(rentAmount > 0, "Rent must be > 0");

        uint256 leaseId = nextLeaseId++;

        leases[leaseId] = Lease({
            leaseId: leaseId,
            propertyId: propertyId,
            landlord: msg.sender,
            tenant: tenant,
            rentAmount: rentAmount,
            dueDate: dueDate,
            securityDeposit: securityDeposit,
            active: false,
            confirmed: false
        });

        // Assign tenant role
        if (!isTenant[tenant]) {
            isTenant[tenant] = true;
        }

        tenantLeases[tenant].push(leaseId);
        landlordLeases[msg.sender].push(leaseId);

        emit LeaseCreated(leaseId, propertyId, msg.sender, tenant);
    }

    /**
     * @notice Tenant confirms a lease, optionally paying security deposit.
     * @param leaseId ID of the lease to confirm
     */
    function confirmLease(uint256 leaseId) external payable leaseExists(leaseId) onlyLeaseTenant(leaseId) {
        Lease storage lease = leases[leaseId];
        require(!lease.confirmed, "Already confirmed");

        if (lease.securityDeposit > 0) {
            require(msg.value == lease.securityDeposit, "Must send exact security deposit");
            leaseEscrow[leaseId] += msg.value;
        }

        lease.confirmed = true;
        lease.active = true;

        emit LeaseConfirmed(leaseId, msg.sender);
    }

    // ──────────────────────────────────────────────
    // Escrow Rent Payment
    // ──────────────────────────────────────────────

    /**
     * @notice Pay rent for a lease. Funds are held in escrow.
     * @param leaseId ID of the lease to pay rent for
     */
    function payRent(uint256 leaseId) external payable nonReentrant leaseExists(leaseId) onlyLeaseTenant(leaseId) {
        Lease storage lease = leases[leaseId];
        require(lease.active, "Lease not active");
        require(lease.confirmed, "Lease not confirmed");
        require(msg.value == lease.rentAmount, "Must send exact rent amount");

        uint256 paymentId = nextPaymentId++;

        payments[paymentId] = Payment({
            paymentId: paymentId,
            leaseId: leaseId,
            amount: msg.value,
            timestamp: block.timestamp,
            released: false,
            payer: msg.sender
        });

        leaseEscrow[leaseId] += msg.value;
        leasePayments[leaseId].push(paymentId);

        emit RentPaid(paymentId, leaseId, msg.sender, msg.value);

        // Auto-release if no dispute
        if (!leaseHasDispute[leaseId]) {
            _releasePayment(paymentId, leaseId);
        }
    }

    /**
     * @notice Landlord can withdraw released escrow funds after due date.
     * @param leaseId ID of the lease
     */
    function withdrawEscrow(uint256 leaseId) external nonReentrant leaseExists(leaseId) onlyLeaseLandlord(leaseId) {
        require(!leaseHasDispute[leaseId], "Active dispute on lease");
        uint256 amount = leaseEscrow[leaseId];
        require(amount > 0, "No escrow balance");

        leaseEscrow[leaseId] = 0;

        (bool success, ) = payable(msg.sender).call{value: amount}("");
        require(success, "Transfer failed");
    }

    /**
     * @dev Internal: release a single payment to the landlord.
     */
    function _releasePayment(uint256 paymentId, uint256 leaseId) internal {
        Payment storage payment = payments[paymentId];
        require(!payment.released, "Already released");

        payment.released = true;
        address landlord = leases[leaseId].landlord;
        uint256 amount = payment.amount;

        leaseEscrow[leaseId] -= amount;

        (bool success, ) = payable(landlord).call{value: amount}("");
        require(success, "Transfer failed");

        emit RentReleased(paymentId, leaseId, landlord, amount);
    }

    // ──────────────────────────────────────────────
    // Maintenance Requests
    // ──────────────────────────────────────────────

    /**
     * @notice Tenant creates a maintenance request.
     * @param leaseId Lease the request is associated with
     * @param description Description of the issue
     */
    function createMaintenanceRequest(uint256 leaseId, string calldata description) external leaseExists(leaseId) onlyLeaseTenant(leaseId) {
        require(leases[leaseId].active, "Lease not active");
        require(bytes(description).length > 0, "Description required");

        uint256 requestId = nextRequestId++;

        maintenanceRequests[requestId] = MaintenanceRequest({
            requestId: requestId,
            leaseId: leaseId,
            description: description,
            resolved: false,
            approved: false,
            tenant: msg.sender
        });

        leaseMaintenanceRequests[leaseId].push(requestId);

        emit MaintenanceCreated(requestId, leaseId, description);
    }

    /**
     * @notice Landlord marks a maintenance request as resolved.
     * @param requestId ID of the maintenance request
     */
    function markResolved(uint256 requestId) external {
        MaintenanceRequest storage req = maintenanceRequests[requestId];
        require(req.requestId == requestId || requestId == 0, "Request not found");
        require(leases[req.leaseId].landlord == msg.sender, "Not lease landlord");
        require(!req.resolved, "Already resolved");

        req.resolved = true;

        emit MaintenanceResolved(requestId);
    }

    /**
     * @notice Tenant approves a resolved maintenance request.
     * @param requestId ID of the maintenance request
     */
    function approveResolution(uint256 requestId) external {
        MaintenanceRequest storage req = maintenanceRequests[requestId];
        require(req.tenant == msg.sender, "Not request tenant");
        require(req.resolved, "Not resolved yet");
        require(!req.approved, "Already approved");

        req.approved = true;

        emit MaintenanceApproved(requestId);
    }

    // ──────────────────────────────────────────────
    // DAO Dispute Resolution
    // ──────────────────────────────────────────────

    /**
     * @notice Raise a dispute on a lease. Freezes escrow withdrawals.
     * @param leaseId ID of the lease in dispute
     */
    function raiseDispute(uint256 leaseId) external leaseExists(leaseId) {
        Lease storage lease = leases[leaseId];
        require(lease.active, "Lease not active");
        require(
            msg.sender == lease.tenant || msg.sender == lease.landlord,
            "Not a party to this lease"
        );
        require(!leaseHasDispute[leaseId], "Dispute already active");

        uint256 disputeId = nextDisputeId++;

        disputes[disputeId] = Dispute({
            disputeId: disputeId,
            leaseId: leaseId,
            raisedBy: msg.sender,
            createdAt: block.timestamp,
            executed: false,
            votesLandlord: 0,
            votesTenant: 0,
            votesSplit: 0,
            totalEscrow: leaseEscrow[leaseId]
        });

        leaseHasDispute[leaseId] = true;
        leaseDisputeId[leaseId] = disputeId;

        emit DisputeRaised(disputeId, leaseId, msg.sender);
    }

    /**
     * @notice Vote on a dispute. Voting weight = token balance.
     * @param disputeId ID of the dispute
     * @param choice 1 = Release to landlord, 2 = Refund tenant, 3 = Split
     */
    function vote(uint256 disputeId, uint8 choice) external {
        Dispute storage dispute = disputes[disputeId];
        require(!dispute.executed, "Dispute already executed");
        require(block.timestamp <= dispute.createdAt + votingPeriod, "Voting period ended");
        require(choice >= 1 && choice <= 3, "Invalid choice");
        require(!hasVoted[disputeId][msg.sender], "Already voted");

        uint256 weight = governanceToken.balanceOf(msg.sender);
        require(weight > 0, "No governance tokens");

        hasVoted[disputeId][msg.sender] = true;

        if (choice == 1) {
            dispute.votesLandlord += weight;
        } else if (choice == 2) {
            dispute.votesTenant += weight;
        } else {
            dispute.votesSplit += weight;
        }

        emit VoteCast(disputeId, msg.sender, choice, weight);
    }

    /**
     * @notice Execute the dispute decision after voting period ends.
     * @param disputeId ID of the dispute to execute
     */
    function executeDecision(uint256 disputeId) external nonReentrant {
        Dispute storage dispute = disputes[disputeId];
        require(!dispute.executed, "Already executed");
        require(block.timestamp > dispute.createdAt + votingPeriod, "Voting still active");

        dispute.executed = true;
        uint256 leaseId = dispute.leaseId;
        uint256 escrowAmount = leaseEscrow[leaseId];

        leaseHasDispute[leaseId] = false;

        // Determine winning choice by simple majority
        uint8 winningChoice;
        if (dispute.votesLandlord >= dispute.votesTenant && dispute.votesLandlord >= dispute.votesSplit) {
            winningChoice = 1; // Release to landlord
        } else if (dispute.votesTenant >= dispute.votesLandlord && dispute.votesTenant >= dispute.votesSplit) {
            winningChoice = 2; // Refund tenant
        } else {
            winningChoice = 3; // Split
        }

        if (escrowAmount > 0) {
            leaseEscrow[leaseId] = 0;

            if (winningChoice == 1) {
                // Release to landlord
                (bool success, ) = payable(leases[leaseId].landlord).call{value: escrowAmount}("");
                require(success, "Transfer to landlord failed");
            } else if (winningChoice == 2) {
                // Refund to tenant
                (bool success, ) = payable(leases[leaseId].tenant).call{value: escrowAmount}("");
                require(success, "Transfer to tenant failed");
            } else {
                // Split 50/50
                uint256 half = escrowAmount / 2;
                uint256 remainder = escrowAmount - half;
                (bool s1, ) = payable(leases[leaseId].landlord).call{value: half}("");
                require(s1, "Transfer to landlord failed");
                (bool s2, ) = payable(leases[leaseId].tenant).call{value: remainder}("");
                require(s2, "Transfer to tenant failed");
            }
        }

        emit DecisionExecuted(disputeId, winningChoice);
    }

    // ──────────────────────────────────────────────
    // View Functions
    // ──────────────────────────────────────────────

    /**
     * @notice Get all property IDs for a landlord
     */
    function getLandlordProperties(address landlord) external view returns (uint256[] memory) {
        return landlordProperties[landlord];
    }

    /**
     * @notice Get all lease IDs for a tenant
     */
    function getTenantLeases(address tenant) external view returns (uint256[] memory) {
        return tenantLeases[tenant];
    }

    /**
     * @notice Get all lease IDs for a landlord
     */
    function getLandlordLeases(address landlord) external view returns (uint256[] memory) {
        return landlordLeases[landlord];
    }

    /**
     * @notice Get all payment IDs for a lease
     */
    function getLeasePayments(uint256 leaseId) external view returns (uint256[] memory) {
        return leasePayments[leaseId];
    }

    /**
     * @notice Get all maintenance request IDs for a lease
     */
    function getLeaseMaintenanceRequests(uint256 leaseId) external view returns (uint256[] memory) {
        return leaseMaintenanceRequests[leaseId];
    }

    /**
     * @notice Get the dispute ID for a lease (if any)
     */
    function getLeaseDisputeId(uint256 leaseId) external view returns (uint256) {
        return leaseDisputeId[leaseId];
    }

    /**
     * @notice Set voting period (for testing purposes)
     * @param _period New voting period in seconds
     */
    function setVotingPeriod(uint256 _period) external {
        // In production, this would be governance-controlled
        votingPeriod = _period;
    }
}
