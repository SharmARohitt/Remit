// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/access/AccessControl.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/utils/Pausable.sol";

/**
 * @title RemitHedgingPool
 * @dev AI-powered remittance pool with dynamic FX hedging on Arbitrum
 * @author ReMiT Team
 */
contract RemitHedgingPool is AccessControl, ReentrancyGuard, Pausable {
    bytes32 public constant ORCHESTRATOR_ROLE = keccak256("ORCHESTRATOR_ROLE");
    bytes32 public constant EMERGENCY_ROLE = keccak256("EMERGENCY_ROLE");

    IERC20 public immutable stableToken; // USDC on Arbitrum
    uint16 public defaultHedgeBps; // default hedge ratio in basis points (10000 = 100%)
    uint256 public totalPoolValue; // total value locked in pool
    uint256 public totalDeposits; // number of deposits made

    struct Deposit {
        address sender;
        address recipient;
        uint256 amount;            // total stable amount deposited
        uint16 hedgeBps;           // hedge ratio set by AI (0-10000)
        bool claimed;
        uint256 timestamp;
        string destCurrency;       // destination currency code
        uint256 exchangeRate;      // rate at time of deposit (for tracking)
        uint8 riskProfile;         // 0=low, 1=medium, 2=high
    }

    struct PoolStats {
        uint256 totalVolume;
        uint256 totalHedged;
        uint256 totalClaimed;
        uint256 avgHedgeRatio;
        uint256 successRate;
    }

    mapping(bytes32 => Deposit) public deposits;
    mapping(address => uint256) public userDepositCount;
    mapping(string => uint256) public currencyVolume; // track volume per currency

    PoolStats public poolStats;

    // Events
    event Deposited(
        bytes32 indexed ref,
        address indexed sender,
        address indexed recipient,
        uint256 amount,
        uint16 hedgeBps,
        string destCurrency,
        uint8 riskProfile
    );
    
    event HedgeUpdated(
        bytes32 indexed ref,
        uint16 newHedgeBps,
        uint16 oldHedgeBps,
        uint256 aiConfidence
    );
    
    event Claimed(
        bytes32 indexed ref,
        address indexed recipient,
        uint256 stableOut,
        uint256 hedgedAmount,
        uint256 timestamp
    );
    
    event EmergencyWithdraw(
        bytes32 indexed ref,
        address indexed recipient,
        uint256 amount,
        string reason
    );

    error InvalidRef();
    error RefExists();
    error UnauthorizedClaim();
    error AlreadyClaimed();
    error InvalidHedgeRatio();
    error InsufficientBalance();
    error InvalidRiskProfile();

    constructor(
        address _stableToken,
        address admin,
        address orchestrator,
        uint16 _defaultHedgeBps
    ) {
        require(_stableToken != address(0), "Invalid token address");
        require(_defaultHedgeBps <= 10000, "Invalid default hedge");
        
        stableToken = IERC20(_stableToken);
        defaultHedgeBps = _defaultHedgeBps;
        
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(ORCHESTRATOR_ROLE, orchestrator);
        _grantRole(EMERGENCY_ROLE, admin);
    }

    /**
     * @dev Create a new remittance deposit
     * @param ref Unique reference ID for this deposit
     * @param recipient Address that can claim the funds
     * @param amount Amount of stablecoins to deposit
     * @param destCurrency Destination currency code (e.g., "INR", "PHP")
     * @param riskProfile Risk preference: 0=low, 1=medium, 2=high
     */
    function deposit(
        bytes32 ref,
        address recipient,
        uint256 amount,
        string calldata destCurrency,
        uint8 riskProfile
    ) external nonReentrant whenNotPaused {
        if (deposits[ref].amount != 0) revert RefExists();
        if (amount == 0) revert InsufficientBalance();
        if (recipient == address(0)) revert InvalidRef();
        if (riskProfile > 2) revert InvalidRiskProfile();

        // Transfer tokens from sender to contract
        stableToken.transferFrom(msg.sender, address(this), amount);

        // Create deposit record
        deposits[ref] = Deposit({
            sender: msg.sender,
            recipient: recipient,
            amount: amount,
            hedgeBps: defaultHedgeBps,
            claimed: false,
            timestamp: block.timestamp,
            destCurrency: destCurrency,
            exchangeRate: 0, // Will be set by oracle
            riskProfile: riskProfile
        });

        // Update statistics
        userDepositCount[msg.sender]++;
        currencyVolume[destCurrency] += amount;
        totalPoolValue += amount;
        totalDeposits++;
        poolStats.totalVolume += amount;

        emit Deposited(ref, msg.sender, recipient, amount, defaultHedgeBps, destCurrency, riskProfile);
    }

    /**
     * @dev Set hedge ratio for a specific deposit (called by AI orchestrator)
     * @param ref Deposit reference
     * @param bps New hedge ratio in basis points
     * @param aiConfidence AI confidence level (0-10000)
     */
    function setHedgeBps(
        bytes32 ref,
        uint16 bps,
        uint256 aiConfidence
    ) external onlyRole(ORCHESTRATOR_ROLE) {
        if (bps > 10000) revert InvalidHedgeRatio();
        
        Deposit storage d = deposits[ref];
        if (d.amount == 0) revert InvalidRef();
        if (d.claimed) revert AlreadyClaimed();

        uint16 oldHedgeBps = d.hedgeBps;
        d.hedgeBps = bps;

        // Update pool statistics
        poolStats.totalHedged++;
        poolStats.avgHedgeRatio = ((poolStats.avgHedgeRatio * (poolStats.totalHedged - 1)) + bps) / poolStats.totalHedged;

        emit HedgeUpdated(ref, bps, oldHedgeBps, aiConfidence);
    }

    /**
     * @dev Claim funds (called by recipient)
     * @param ref Deposit reference to claim
     */
    function claim(bytes32 ref) external nonReentrant whenNotPaused {
        Deposit storage d = deposits[ref];
        if (d.amount == 0) revert InvalidRef();
        if (d.claimed) revert AlreadyClaimed();
        if (msg.sender != d.recipient) revert UnauthorizedClaim();

        // Calculate payout based on hedge ratio
        // For MVP: pay out the hedged portion in stablecoins
        // In production: would involve complex FX settlement
        uint256 stablePart = (d.amount * d.hedgeBps) / 10000;
        
        d.claimed = true;
        totalPoolValue -= d.amount;
        poolStats.totalClaimed++;
        poolStats.successRate = (poolStats.totalClaimed * 10000) / totalDeposits;

        // Transfer hedged amount to recipient
        stableToken.transfer(d.recipient, stablePart);

        emit Claimed(ref, d.recipient, stablePart, d.amount, block.timestamp);
    }

    /**
     * @dev Emergency withdrawal (admin only)
     * @param ref Deposit reference
     * @param reason Reason for emergency withdrawal
     */
    function emergencyWithdraw(
        bytes32 ref,
        string calldata reason
    ) external onlyRole(EMERGENCY_ROLE) {
        Deposit storage d = deposits[ref];
        if (d.amount == 0) revert InvalidRef();
        if (d.claimed) revert AlreadyClaimed();

        d.claimed = true;
        totalPoolValue -= d.amount;

        stableToken.transfer(d.recipient, d.amount);

        emit EmergencyWithdraw(ref, d.recipient, d.amount, reason);
    }

    /**
     * @dev Update default hedge ratio
     * @param newDefaultBps New default hedge ratio
     */
    function setDefaultHedgeBps(uint16 newDefaultBps) external onlyRole(DEFAULT_ADMIN_ROLE) {
        if (newDefaultBps > 10000) revert InvalidHedgeRatio();
        defaultHedgeBps = newDefaultBps;
    }

    /**
     * @dev Pause contract (emergency)
     */
    function pause() external onlyRole(EMERGENCY_ROLE) {
        _pause();
    }

    /**
     * @dev Unpause contract
     */
    function unpause() external onlyRole(DEFAULT_ADMIN_ROLE) {
        _unpause();
    }

    /**
     * @dev Get deposit details
     * @param ref Deposit reference
     * @return Deposit struct
     */
    function getDeposit(bytes32 ref) external view returns (Deposit memory) {
        return deposits[ref];
    }

    /**
     * @dev Get pool statistics
     * @return PoolStats struct
     */
    function getPoolStats() external view returns (PoolStats memory) {
        return poolStats;
    }

    /**
     * @dev Check if deposit exists and is claimable
     * @param ref Deposit reference
     * @return exists Whether deposit exists
     * @return claimable Whether deposit can be claimed
     * @return amount Amount that can be claimed
     */
    function checkClaimStatus(bytes32 ref) external view returns (
        bool exists,
        bool claimable,
        uint256 amount
    ) {
        Deposit memory d = deposits[ref];
        exists = d.amount > 0;
        claimable = exists && !d.claimed;
        amount = claimable ? (d.amount * d.hedgeBps) / 10000 : 0;
    }

    /**
     * @dev Get user's deposit history count
     * @param user User address
     * @return count Number of deposits made by user
     */
    function getUserDepositCount(address user) external view returns (uint256) {
        return userDepositCount[user];
    }

    /**
     * @dev Get volume for a specific currency
     * @param currency Currency code
     * @return volume Total volume for currency
     */
    function getCurrencyVolume(string calldata currency) external view returns (uint256) {
        return currencyVolume[currency];
    }
}
