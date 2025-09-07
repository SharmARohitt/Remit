// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title OracleMock
 * @dev Mock price feed oracle for testing (simulates Chainlink)
 * @author ReMiT Team
 */
contract OracleMock is Ownable {
    struct PriceFeed {
        int256 price;
        uint256 timestamp;
        uint80 roundId;
        bool isValid;
    }

    mapping(string => PriceFeed) public priceFeeds;
    mapping(string => int256[]) public priceHistory;
    
    uint8 public constant decimals = 8;
    uint256 public constant version = 4;

    event PriceUpdated(string pair, int256 price, uint256 timestamp);
    event PriceFeedAdded(string pair, int256 initialPrice);

    constructor() Ownable(msg.sender) {}

    /**
     * @dev Add a new price feed pair
     * @param pair Currency pair (e.g., "USD/INR")
     * @param initialPrice Initial price with 8 decimals
     */
    function addPriceFeed(string calldata pair, int256 initialPrice) external onlyOwner {
        require(initialPrice > 0, "Invalid price");
        
        priceFeeds[pair] = PriceFeed({
            price: initialPrice,
            timestamp: block.timestamp,
            roundId: 1,
            isValid: true
        });
        
        priceHistory[pair].push(initialPrice);
        
        emit PriceFeedAdded(pair, initialPrice);
    }

    /**
     * @dev Update price for a currency pair
     * @param pair Currency pair (e.g., "USD/INR")
     * @param newPrice New price with 8 decimals
     */
    function setPrice(string calldata pair, int256 newPrice) external onlyOwner {
        require(newPrice > 0, "Invalid price");
        require(priceFeeds[pair].isValid, "Pair not supported");
        
        PriceFeed storage feed = priceFeeds[pair];
        feed.price = newPrice;
        feed.timestamp = block.timestamp;
        feed.roundId++;
        
        priceHistory[pair].push(newPrice);
        
        // Keep only last 100 prices for history
        if (priceHistory[pair].length > 100) {
            // Shift array left (remove first element)
            for (uint i = 0; i < priceHistory[pair].length - 1; i++) {
                priceHistory[pair][i] = priceHistory[pair][i + 1];
            }
            priceHistory[pair].pop();
        }
        
        emit PriceUpdated(pair, newPrice, block.timestamp);
    }

    /**
     * @dev Get latest price (Chainlink-compatible)
     * @param pair Currency pair
     * @return price Latest price
     */
    function latestAnswer(string calldata pair) external view returns (int256) {
        require(priceFeeds[pair].isValid, "Pair not supported");
        return priceFeeds[pair].price;
    }

    /**
     * @dev Get latest round data (Chainlink-compatible)
     * @param pair Currency pair
     * @return roundId Round ID
     * @return answer Price
     * @return startedAt Started timestamp
     * @return updatedAt Updated timestamp
     * @return answeredInRound Answered in round
     */
    function latestRoundData(string calldata pair) external view returns (
        uint80 roundId,
        int256 answer,
        uint256 startedAt,
        uint256 updatedAt,
        uint80 answeredInRound
    ) {
        require(priceFeeds[pair].isValid, "Pair not supported");
        
        PriceFeed memory feed = priceFeeds[pair];
        return (
            feed.roundId,
            feed.price,
            feed.timestamp,
            feed.timestamp,
            feed.roundId
        );
    }

    /**
     * @dev Get price history for a pair
     * @param pair Currency pair
     * @return prices Array of historical prices
     */
    function getPriceHistory(string calldata pair) external view returns (int256[] memory) {
        require(priceFeeds[pair].isValid, "Pair not supported");
        return priceHistory[pair];
    }

    /**
     * @dev Get price at specific round
     * @param pair Currency pair
     * @param roundId Round ID
     * @return price Price at round (simplified - returns latest for demo)
     */
    function getAnswer(string calldata pair, uint256 roundId) external view returns (int256) {
        require(priceFeeds[pair].isValid, "Pair not supported");
        require(roundId <= priceFeeds[pair].roundId, "Round not found");
        return priceFeeds[pair].price; // Simplified for demo
    }

    /**
     * @dev Simulate price volatility for testing
     * @param pair Currency pair
     * @param volatilityBps Volatility in basis points (100 = 1%)
     */
    function simulateVolatility(string calldata pair, uint256 volatilityBps) external onlyOwner {
        require(priceFeeds[pair].isValid, "Pair not supported");
        require(volatilityBps <= 1000, "Volatility too high"); // Max 10%
        
        PriceFeed storage feed = priceFeeds[pair];
        
        // Simple random-like volatility using block properties
        uint256 randomFactor = uint256(keccak256(abi.encodePacked(
            block.timestamp,
            block.prevrandao,
            pair
        ))) % 200; // 0-199
        
        // Apply volatility: ±volatilityBps
        int256 change = int256((feed.price * int256(volatilityBps) * int256(randomFactor - 100)) / 1000000);
        int256 newPrice = feed.price + change;
        
        if (newPrice > 0) {
            feed.price = newPrice;
            feed.timestamp = block.timestamp;
            feed.roundId++;
            
            priceHistory[pair].push(newPrice);
            
            emit PriceUpdated(pair, newPrice, block.timestamp);
        }
    }

    /**
     * @dev Check if pair is supported
     * @param pair Currency pair
     * @return supported Whether pair is supported
     */
    function isPairSupported(string calldata pair) external view returns (bool) {
        return priceFeeds[pair].isValid;
    }

    /**
     * @dev Get all supported pairs (up to 10 for gas efficiency)
     * @return pairs Array of supported currency pairs
     */
    function getSupportedPairs() external view returns (string[] memory pairs) {
        // Note: This is a simplified implementation
        // In production, you'd maintain a separate array of pair names
        pairs = new string[](0);
        return pairs;
    }
}
