import { Router } from 'express';
import { body, param, validationResult } from 'express-validator';
import { asyncHandler } from '../middleware/error.middleware';
import { getBlockchainService } from '../services/blockchain.service';
import { calculateHedgeRatio } from '../services/ai.service';
import { ethers } from 'ethers';

const router = Router();

// Create deposit reference
router.post('/create-ref',
  [
    body('recipientAddress').isEthereumAddress().withMessage('Invalid Ethereum address'),
    body('amount').isFloat({ min: 0.01 }).withMessage('Amount must be greater than 0.01'),
    body('destCurrency').isIn(['INR', 'PHP', 'NGN', 'MXN']).withMessage('Unsupported currency'),
    body('riskProfile').isInt({ min: 0, max: 2 }).withMessage('Risk profile must be 0, 1, or 2')
  ],
  asyncHandler(async (req: any, res: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { recipientAddress, amount, destCurrency, riskProfile } = req.body;
    
    // Generate unique deposit reference
    const timestamp = Date.now();
    const nonce = Math.floor(Math.random() * 1000000);
    const depositRef = ethers.keccak256(
      ethers.toUtf8Bytes(`${recipientAddress}-${amount}-${destCurrency}-${timestamp}-${nonce}`)
    );

    res.json({
      success: true,
      data: {
        depositRef,
        recipientAddress,
        amount,
        destCurrency,
        riskProfile,
        timestamp
      }
    });
  })
);

// Get deposit status
router.get('/:ref', 
  [
    param('ref').isLength({ min: 66, max: 66 }).withMessage('Invalid deposit reference')
  ],
  asyncHandler(async (req: any, res: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { ref } = req.params;
    const blockchainService = getBlockchainService();
    
    try {
      const deposit = await blockchainService.getDeposit(ref);
      
      res.json({
        success: true,
        data: {
          depositRef: ref,
          ...deposit,
          hedgeRatioPercent: deposit.hedgeBps / 100,
          amountFormatted: ethers.formatUnits(deposit.amount, 6)
        }
      });
    } catch (error) {
      res.status(404).json({
        success: false,
        message: 'Deposit not found'
      });
    }
  })
);

// Manual hedge calculation (for testing)
router.post('/:ref/calculate-hedge',
  [
    param('ref').isLength({ min: 66, max: 66 }).withMessage('Invalid deposit reference')
  ],
  asyncHandler(async (req: any, res: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { ref } = req.params;
    const blockchainService = getBlockchainService();
    
    try {
      const deposit = await blockchainService.getDeposit(ref);
      
      if (deposit.claimed) {
        return res.status(400).json({
          success: false,
          message: 'Deposit already claimed'
        });
      }

      // Calculate hedge ratio
      const aiResponse = await calculateHedgeRatio({
        pair: `USD/${deposit.destCurrency}`,
        amount: deposit.amount,
        riskProfile: deposit.riskProfile,
        depositRef: ref
      });

      if (aiResponse.success) {
        // Set hedge ratio on blockchain
        const txResult = await blockchainService.setHedgeRatio(
          ref,
          Math.round(aiResponse.hedge_ratio * 10000),
          Math.round(aiResponse.confidence * 10000)
        );

        res.json({
          success: true,
          data: {
            hedgeRatio: aiResponse.hedge_ratio,
            confidence: aiResponse.confidence,
            explanation: aiResponse.explain,
            transactionHash: txResult.txHash,
            gasUsed: txResult.gasUsed
          }
        });
      } else {
        res.status(500).json({
          success: false,
          message: 'Failed to calculate hedge ratio',
          data: aiResponse
        });
      }
    } catch (error) {
      throw error;
    }
  })
);

// Get user's deposit history
router.get('/history/:address',
  [
    param('address').isEthereumAddress().withMessage('Invalid Ethereum address')
  ],
  asyncHandler(async (req: any, res: any) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
      return res.status(400).json({
        success: false,
        errors: errors.array()
      });
    }

    const { address } = req.params;
    const blockchainService = getBlockchainService();
    
    try {
      // Get recent deposit events for this address
      const events = await blockchainService.getRecentEvents('Deposited');
      
      const userDeposits = events
        .filter((event: any) => event.args[1].toLowerCase() === address.toLowerCase())
        .map((event: any) => ({
          depositRef: event.args[0],
          sender: event.args[1],
          recipient: event.args[2],
          amount: ethers.formatUnits(event.args[3], 6),
          destCurrency: event.args[5],
          riskProfile: event.args[6],
          blockNumber: event.blockNumber,
          transactionHash: event.transactionHash
        }));

      res.json({
        success: true,
        data: {
          address,
          deposits: userDeposits,
          totalDeposits: userDeposits.length
        }
      });
    } catch (error) {
      throw error;
    }
  })
);

export default router;
