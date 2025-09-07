import axios from 'axios';
import { logger } from '../utils/logger';

interface HedgeCalculationRequest {
  pair: string;
  amount: string;
  riskProfile: number;
  depositRef: string;
}

interface HedgeCalculationResponse {
  success: boolean;
  hedge_ratio: number;
  confidence: number;
  explain?: string;
  signals?: any;
}

export class AIService {
  private baseUrl: string;
  private timeout: number;

  constructor() {
    this.baseUrl = process.env.AI_SERVICE_URL || 'http://localhost:8000';
    this.timeout = parseInt(process.env.AI_SERVICE_TIMEOUT || '10000');
  }

  async calculateHedgeRatio(request: HedgeCalculationRequest): Promise<HedgeCalculationResponse> {
    try {
      logger.info(`Calculating hedge ratio for ${request.pair}, amount: ${request.amount}`);

      // Get current market data
      const marketData = await this.getMarketData(request.pair);
      
      // Prepare AI request
      const aiRequest = {
        pair: request.pair,
        now_rate: marketData.currentRate,
        historical_rates: marketData.historicalRates,
        pool_liquidity: {
          stable_usdc: 120000, // Mock data - in production, get from contract
          alt_eth: 500
        },
        fees_bps: {
          swap: 20,
          withdraw: 10
        },
        risk_pref: this.mapRiskProfile(request.riskProfile),
        horizon_hours: 24
      };

      const response = await axios.post(
        `${this.baseUrl}/predict`,
        aiRequest,
        {
          timeout: this.timeout,
          headers: {
            'Content-Type': 'application/json'
          }
        }
      );

      logger.info(`AI hedge calculation successful: ${response.data.hedge_ratio} (confidence: ${response.data.confidence})`);

      return {
        success: true,
        hedge_ratio: response.data.hedge_ratio,
        confidence: response.data.confidence,
        explain: response.data.explain,
        signals: response.data.signals
      };

    } catch (error) {
      logger.error('AI hedge calculation failed:', error);
      
      // Fallback to default hedge ratios based on risk profile
      const fallbackRatio = this.getFallbackHedgeRatio(request.riskProfile);
      
      return {
        success: false,
        hedge_ratio: fallbackRatio,
        confidence: 0.5, // Low confidence for fallback
        explain: 'AI service unavailable, using fallback ratio'
      };
    }
  }

  private async getMarketData(pair: string) {
    try {
      // Try to get real exchange rate data
      const [base, quote] = pair.split('/');
      const apiUrl = `${process.env.EXCHANGE_RATE_BASE_URL || 'https://api.exchangerate-api.com/v4/latest'}/${base}`;
      
      const response = await axios.get(apiUrl, { timeout: 5000 });
      const currentRate = response.data.rates[quote];
      
      // Generate mock historical data (in production, use real historical API)
      const historicalRates = this.generateMockHistoricalData(currentRate);
      
      return {
        currentRate,
        historicalRates
      };
    } catch (error) {
      logger.warn(`Failed to fetch market data for ${pair}, using mock data:`, error);
      
      // Fallback to mock data
      const mockRates = {
        'USD/INR': 83.42,
        'USD/PHP': 56.50,
        'USD/NGN': 785.00,
        'USD/MXN': 17.20
      };
      
      const currentRate = mockRates[pair as keyof typeof mockRates] || 1.0;
      const historicalRates = this.generateMockHistoricalData(currentRate);
      
      return {
        currentRate,
        historicalRates
      };
    }
  }

  private generateMockHistoricalData(currentRate: number): number[] {
    const points = 100;
    const data: number[] = [];
    let rate = currentRate;
    
    // Generate data with some volatility
    for (let i = 0; i < points; i++) {
      const volatility = (Math.random() - 0.5) * 0.02; // ±1% volatility
      rate = rate * (1 + volatility);
      data.unshift(rate); // Add to beginning (oldest first)
    }
    
    return data;
  }

  private mapRiskProfile(riskProfile: number): string {
    switch (riskProfile) {
      case 0: return 'low';
      case 1: return 'medium';
      case 2: return 'high';
      default: return 'medium';
    }
  }

  private getFallbackHedgeRatio(riskProfile: number): number {
    switch (riskProfile) {
      case 0: return 0.95; // 95% hedge for low risk
      case 1: return 0.80; // 80% hedge for medium risk
      case 2: return 0.60; // 60% hedge for high risk
      default: return 0.80;
    }
  }

  async healthCheck(): Promise<{ status: string; latency?: number }> {
    try {
      const startTime = Date.now();
      
      await axios.get(`${this.baseUrl}/health`, {
        timeout: 5000
      });
      
      const latency = Date.now() - startTime;
      
      return {
        status: 'healthy',
        latency
      };
    } catch (error) {
      logger.error('AI service health check failed:', error);
      return {
        status: 'unhealthy'
      };
    }
  }
}

let aiService: AIService;

export function initializeAIService(): void {
  aiService = new AIService();
  logger.info('🤖 AI service initialized');
}

export function getAIService(): AIService {
  if (!aiService) {
    initializeAIService();
  }
  return aiService;
}

// Export function for use in blockchain service
export async function calculateHedgeRatio(request: HedgeCalculationRequest): Promise<HedgeCalculationResponse> {
  return getAIService().calculateHedgeRatio(request);
}
