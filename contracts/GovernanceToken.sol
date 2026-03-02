// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title GovernanceToken
 * @notice ERC20 token used for DAO dispute voting in the Rent Management system.
 * @dev Token holders can vote on disputes between landlords and tenants.
 *      The contract owner (RentDAO) can mint tokens to participants.
 */
contract GovernanceToken is ERC20, Ownable {
    /// @notice Initial supply minted to deployer: 1,000,000 tokens
    uint256 public constant INITIAL_SUPPLY = 1_000_000 * 10 ** 18;

    /// @notice Amount of tokens distributed to new participants
    uint256 public constant PARTICIPANT_ALLOCATION = 100 * 10 ** 18;

    /// @notice Tracks addresses that have already received participant tokens
    mapping(address => bool) public hasReceivedTokens;

    // ──────────────────────────────────────────────
    // Events
    // ──────────────────────────────────────────────

    event TokensDistributed(address indexed recipient, uint256 amount);

    // ──────────────────────────────────────────────
    // Constructor
    // ──────────────────────────────────────────────

    /**
     * @param initialOwner Address that receives the initial supply and ownership
     */
    constructor(address initialOwner)
        ERC20("RentDAO Governance", "RDAO")
        Ownable(initialOwner)
    {
        _mint(initialOwner, INITIAL_SUPPLY);
    }

    // ──────────────────────────────────────────────
    // Public / External Functions
    // ──────────────────────────────────────────────

    /**
     * @notice Mint tokens to a specific address. Only callable by owner.
     * @param to Recipient address
     * @param amount Amount of tokens to mint
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }

    /**
     * @notice Distribute participant tokens to a new user (landlord or tenant).
     *         Each address can only receive tokens once.
     * @param participant Address of the new participant
     */
    function distributeToParticipant(address participant) external onlyOwner {
        require(!hasReceivedTokens[participant], "Already received tokens");
        hasReceivedTokens[participant] = true;
        _mint(participant, PARTICIPANT_ALLOCATION);
        emit TokensDistributed(participant, PARTICIPANT_ALLOCATION);
    }
}
