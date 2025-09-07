import { ethers } from 'ethers';
import { logger } from '../utils/logger';

// Contract ABIs (simplified - in production, import from artifacts)
const REMIT_POOL_ABI = [
  "event Deposited(bytes32 indexed ref, address indexed sender, address indexed recipient, uint256 amount, uint16 hedgeBps, string destCurrency, uint8 riskProfile)",
  "event HedgeUpdated(bytes32 indexed ref, uint16 newHedgeBps, uint16 oldHedgeBps, uint256 aiConfidence)",
  "event Claimed(bytes32 indexed ref, address indexed recipient, uint256 stableOut, uint256 hedgedAmount, uint256 timestamp)",
  "function setHedgeBps(bytes32 ref, uint16 bps, uint256 aiConfidence) external",
  "function getDeposit(bytes32 ref) external view returns (tuple(address sender, address recipient, uint256 amount, uint16 hedgeBps, bool claimed, uint256 timestamp, string destCurrency, uint256 exchangeRate, uint8 riskProfile))"
];

export class BlockchainService {
  private provider: ethers.JsonRpcProvider;
  private orchestratorWallet: ethers.Wallet;
  private remitPoolContract: ethers.Contract;
  
  constructor() {
    // Initialize provider
    const rpcUrl = process.env.NETWORK === 'arbitrumSepolia' 
      ? process.env.RPC_URL_SEPOLIA 
      : process.env.RPC_URL_ARBITRUM;
    
    if (!rpcUrl) {
      throw new Error('RPC URL not configured');
    }
    
    this.provider = new ethers.JsonRpcProvider(rpcUrl);
    
    // Initialize orchestrator wallet
    const privateKey = process.env.ORCHESTRATOR_PRIVATE_KEY;
    if (!privateKey) {
      throw new Error('Orchestrator private key not configured');
    }
    
    this.orchestratorWallet = new ethers.Wallet(privateKey, this.provider);
    
    // Initialize contract
    const contractAddress = process.env.REMIT_POOL_ADDRESS;
    if (!contractAddress) {
      throw new Error('RemitPool contract address not configured');
    }
    
    this.remitPoolContract = new ethers.Contract(
      contractAddress,
      REMIT_POOL_ABI,
      this.orchestratorWallet
    );
  }

  async getNetworkInfo() {
    const network = await this.provider.getNetwork();
    const blockNumber = await this.provider.getBlockNumber();
    const balance = await this.provider.getBalance(this.orchestratorWallet.address);
    
    return {
      chainId: network.chainId.toString(),
      blockNumber,
      orchestratorBalance: ethers.formatEther(balance),
      orchestratorAddress: this.orchestratorWallet.address
    };
  }

  async setHedgeRatio(
    depositRef: string, 
    hedgeBps: number, 
    aiConfidence: number
  ): Promise<{ txHash: string; gasUsed?: string }> {
    try {
      logger.info(`Setting hedge ratio for ${depositRef}: ${hedgeBps} bps, confidence: ${aiConfidence}`);
      
      const tx = await this.remitPoolContract.setHedgeBps(
        depositRef,
        hedgeBps,
        aiConfidence
      );
      
      logger.info(`Transaction sent: ${tx.hash}`);
      
      const receipt = await tx.wait();
      logger.info(`Transaction confirmed: ${receipt.hash}, Gas used: ${receipt.gasUsed}`);
      
      return {
        txHash: receipt.hash,
        gasUsed: receipt.gasUsed?.toString()
      };
    } catch (error) {
      logger.error('Failed to set hedge ratio:', error);
      throw error;
    }
  }

  async getDeposit(depositRef: string) {
    try {
      const deposit = await this.remitPoolContract.getDeposit(depositRef);
      
      return {
        sender: deposit.sender,
        recipient: deposit.recipient,
        amount: deposit.amount.toString(),
        hedgeBps: deposit.hedgeBps,
        claimed: deposit.claimed,
        timestamp: deposit.timestamp.toString(),
        destCurrency: deposit.destCurrency,
        exchangeRate: deposit.exchangeRate.toString(),
        riskProfile: deposit.riskProfile
      };
    } catch (error) {
      logger.error(`Failed to get deposit ${depositRef}:`, error);
      throw error;
    }
  }

  setupEventListeners(eventHandlers: {
    onDeposited?: (event: any) => void;
    onHedgeUpdated?: (event: any) => void;
    onClaimed?: (event: any) => void;
  }) {
    if (eventHandlers.onDeposited) {
      this.remitPoolContract.on('Deposited', (...args: any[]) => {
        const event = args[args.length - 1]; // Last arg is the event object
        eventHandlers.onDeposited!(event);
      });
      logger.info('✅ Listening for Deposited events');
    }

    if (eventHandlers.onHedgeUpdated) {
      this.remitPoolContract.on('HedgeUpdated', (...args: any[]) => {
        const event = args[args.length - 1]; // Last arg is the event object
        eventHandlers.onHedgeUpdated!(event);
      });
      logger.info('✅ Listening for HedgeUpdated events');
    }

    if (eventHandlers.onClaimed) {
      this.remitPoolContract.on('Claimed', (...args: any[]) => {
        const event = args[args.length - 1]; // Last arg is the event object
        eventHandlers.onClaimed!(event);
      });
      logger.info('✅ Listening for Claimed events');
    }
  }

  async getRecentEvents(eventName: string, fromBlock?: number) {
    try {
      const filter = this.remitPoolContract.filters[eventName]();
      const events = await this.remitPoolContract.queryFilter(
        filter, 
        fromBlock || -1000 // Last 1000 blocks
      );
      
      return events.map(event => ({
        blockNumber: event.blockNumber,
        transactionHash: event.transactionHash,
        args: (event as any).args // Type assertion for args property
      }));
    } catch (error) {
      logger.error(`Failed to get ${eventName} events:`, error);
      throw error;
    }
  }
}

let blockchainService: BlockchainService;

export async function initializeBlockchainService(): Promise<void> {
  try {
    blockchainService = new BlockchainService();
    
    const networkInfo = await blockchainService.getNetworkInfo();
    logger.info('🔗 Blockchain service initialized:', networkInfo);
    
    // Setup event listeners
    blockchainService.setupEventListeners({
      onDeposited: (event: any) => {
        const args = event.args || [];
        logger.info(`💰 New deposit: ${args[0]} - ${ethers.formatUnits(args[3] || 0, 6)} USDC to ${args[5] || 'unknown'}`);
        // Trigger AI hedge calculation
        handleNewDeposit(args[0] || '', {
          sender: args[1] || '',
          recipient: args[2] || '',
          amount: (args[3] || 0).toString(),
          destCurrency: args[5] || '',
          riskProfile: args[6] || 1,
          hedgeBps: args[4] || 0
        });
      },
      onHedgeUpdated: (event: any) => {
        const args = event.args || [];
        logger.info(`📊 Hedge updated: ${args[0]} - ${args[2]} → ${args[1]} bps (confidence: ${args[3]})`);
      },
      onClaimed: (event: any) => {
        const args = event.args || [];
        logger.info(`✅ Claimed: ${args[0]} - ${ethers.formatUnits(args[2] || 0, 6)} USDC to ${args[1]}`);
      }
    });
    
  } catch (error) {
    logger.error('❌ Failed to initialize blockchain service:', error);
    throw error;
  }
}

export function getBlockchainService(): BlockchainService {
  if (!blockchainService) {
    throw new Error('Blockchain service not initialized');
  }
  return blockchainService;
}

// Handle new deposits by triggering AI hedge calculation
async function handleNewDeposit(depositRef: string, deposit: any) {
  try {
    logger.info(`Processing new deposit ${depositRef}`);
    
    // Mock AI calculation - in production this would call the AI service
    let hedgeRatio: number;
    switch (deposit.riskProfile) {
      case 0: // Conservative
        hedgeRatio = 0.85 + Math.random() * 0.1; // 85-95%
        break;
      case 1: // Moderate
        hedgeRatio = 0.65 + Math.random() * 0.2; // 65-85%
        break;
      case 2: // Aggressive
        hedgeRatio = 0.45 + Math.random() * 0.2; // 45-65%
        break;
      default:
        hedgeRatio = 0.725;
    }
    
    const confidence = 0.75 + Math.random() * 0.2; // 75-95% confidence
    
    // Set hedge ratio on contract
    await blockchainService.setHedgeRatio(
      depositRef,
      Math.round(hedgeRatio * 10000), // Convert to bps
      Math.round(confidence * 10000)
    );
    
  } catch (error) {
    logger.error(`Failed to handle new deposit ${depositRef}:`, error);
  }
}
