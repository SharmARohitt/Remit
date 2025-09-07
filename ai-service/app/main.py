from fastapi import FastAPI, HTTPException
from pydantic import BaseModel
from typing import List, Dict, Any, Optional
import math
import json

app = FastAPI(
    title="ReMiT AI Hedging Engine",
    description="Temporal-fractal FX prediction for optimal hedge ratios",
    version="1.0.0"
)

class PredictionRequest(BaseModel):
    pair: str
    now_rate: float
    historical_rates: List[float]
    pool_liquidity: Dict[str, float]
    fees_bps: Dict[str, int]
    risk_pref: str = "medium"
    horizon_hours: int = 24

class PredictionResponse(BaseModel):
    hedge_ratio: float
    confidence: float
    explain: str
    signals: Dict[str, Any]

class TemporalFractalPredictor:
    """
    Simplified temporal-fractal prediction algorithm for FX hedging
    Uses mathematical analysis without heavy dependencies
    """
    
    def __init__(self):
        self.risk_multipliers = {
            "low": 0.7,
            "medium": 1.0,
            "high": 1.3
        }
    
    def calculate_ema(self, prices: List[float], period: int) -> float:
        """Calculate Exponential Moving Average"""
        if len(prices) < period:
            return sum(prices) / len(prices)
        
        multiplier = 2.0 / (period + 1)
        ema = prices[0]
        
        for price in prices[1:]:
            ema = (price * multiplier) + (ema * (1 - multiplier))
        
        return ema
    
    def calculate_volatility(self, prices: List[float]) -> float:
        """Calculate price volatility"""
        if len(prices) < 2:
            return 0.0
        
        mean_price = sum(prices) / len(prices)
        variance = sum((p - mean_price) ** 2 for p in prices) / len(prices)
        return math.sqrt(variance) / mean_price  # Coefficient of variation
    
    def detect_trend(self, prices: List[float]) -> tuple:
        """Detect trend direction and strength"""
        if len(prices) < 3:
            return "neutral", 0.0
        
        # Calculate short and long EMAs
        short_ema = self.calculate_ema(prices[-5:], 3)
        long_ema = self.calculate_ema(prices, len(prices) // 2)
        
        trend_diff = (short_ema - long_ema) / long_ema
        
        if trend_diff > 0.005:
            return "bullish", min(abs(trend_diff) * 20, 1.0)
        elif trend_diff < -0.005:
            return "bearish", min(abs(trend_diff) * 20, 1.0)
        else:
            return "neutral", abs(trend_diff) * 10
    
    def calculate_fractal_dimension(self, prices: List[float]) -> float:
        """Simplified fractal dimension calculation"""
        if len(prices) < 4:
            return 1.5
        
        # Calculate relative price changes
        changes = [abs(prices[i] - prices[i-1]) / prices[i-1] 
                  for i in range(1, len(prices))]
        
        # Simple fractal approximation
        volatility = sum(changes) / len(changes)
        
        # Higher volatility = higher fractal dimension
        fractal_dim = 1.0 + min(volatility * 100, 1.0)
        return fractal_dim
    
    def predict_hedge_ratio(self, request: PredictionRequest) -> PredictionResponse:
        """
        Main prediction logic using temporal-fractal analysis
        """
        try:
            prices = request.historical_rates + [request.now_rate]
            
            # 1. Trend Analysis
            trend_direction, trend_strength = self.detect_trend(prices)
            
            # 2. Volatility Analysis
            volatility = self.calculate_volatility(prices)
            
            # 3. Fractal Dimension
            fractal_dim = self.calculate_fractal_dimension(prices)
            
            # 4. EMA Analysis
            ema_21 = self.calculate_ema(prices, min(21, len(prices)))
            price_vs_ema = (request.now_rate - ema_21) / ema_21
            
            # 5. Base hedge ratio calculation
            base_hedge = 0.5  # Start with 50%
            
            # Adjust for trend
            if trend_direction == "bearish":
                base_hedge += trend_strength * 0.3
            elif trend_direction == "bullish":
                base_hedge -= trend_strength * 0.2
            
            # Adjust for volatility
            volatility_adjustment = min(volatility * 2, 0.3)
            base_hedge += volatility_adjustment
            
            # Adjust for fractal dimension (market complexity)
            fractal_adjustment = (fractal_dim - 1.5) * 0.1
            base_hedge += fractal_adjustment
            
            # Risk preference adjustment
            risk_multiplier = self.risk_multipliers.get(request.risk_pref, 1.0)
            base_hedge *= risk_multiplier
            
            # Pool liquidity adjustment
            total_liquidity = sum(request.pool_liquidity.values())
            if total_liquidity < 100000:  # Low liquidity
                base_hedge += 0.1
            
            # Fee adjustment
            total_fees = sum(request.fees_bps.values()) / 10000
            base_hedge += total_fees
            
            # Clamp to reasonable range
            hedge_ratio = max(0.1, min(0.95, base_hedge))
            
            # Calculate confidence
            confidence = self._calculate_confidence(
                trend_strength, volatility, len(prices)
            )
            
            # Generate explanation
            explanation = self._generate_explanation(
                trend_direction, trend_strength, volatility, 
                fractal_dim, hedge_ratio, confidence
            )
            
            # Prepare signals
            signals = {
                "trend": trend_direction,
                "trend_strength": round(trend_strength, 3),
                "volatility": round(volatility, 4),
                "fractal_dimension": round(fractal_dim, 3),
                "price_vs_ema_21": round(price_vs_ema, 4),
                "base_liquidity": total_liquidity,
                "risk_preference": request.risk_pref
            }
            
            return PredictionResponse(
                hedge_ratio=round(hedge_ratio, 3),
                confidence=round(confidence, 2),
                explain=explanation,
                signals=signals
            )
            
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"Prediction error: {str(e)}")
    
    def _calculate_confidence(self, trend_strength: float, volatility: float, data_points: int) -> float:
        """Calculate prediction confidence"""
        # Base confidence from data quantity
        data_confidence = min(data_points / 20, 1.0) * 0.4
        
        # Trend confidence
        trend_confidence = trend_strength * 0.3
        
        # Volatility confidence (lower volatility = higher confidence)
        vol_confidence = max(0, 0.3 - volatility * 5)
        
        total_confidence = (data_confidence + trend_confidence + vol_confidence) * 100
        return max(30, min(95, total_confidence))
    
    def _generate_explanation(self, trend: str, trend_strength: float, 
                            volatility: float, fractal_dim: float, 
                            hedge_ratio: float, confidence: float) -> str:
        """Generate human-readable explanation"""
        
        trend_desc = {
            "bullish": "upward trend detected",
            "bearish": "downward trend detected", 
            "neutral": "sideways movement observed"
        }
        
        vol_desc = "high" if volatility > 0.02 else "moderate" if volatility > 0.01 else "low"
        
        explanation = (
            f"Market analysis: {trend_desc.get(trend, 'neutral')} "
            f"with {vol_desc} volatility ({volatility:.3f}). "
            f"Fractal complexity: {fractal_dim:.2f}. "
            f"Recommended hedge: {hedge_ratio*100:.1f}% "
            f"(confidence: {confidence:.1f}%)"
        )
        
        return explanation

# Initialize predictor
predictor = TemporalFractalPredictor()

@app.get("/")
async def root():
    return {
        "service": "ReMiT AI Hedging Engine",
        "version": "1.0.0",
        "status": "active",
        "description": "Temporal-fractal FX prediction for optimal hedge ratios"
    }

@app.get("/health")
async def health_check():
    return {
        "status": "healthy",
        "timestamp": "2024-01-15T10:30:00.000Z",
        "service": "ai-hedging-engine"
    }

@app.get("/currencies")
async def get_supported_currencies():
    return {
        "supported_pairs": ["USD/INR", "USD/PHP", "USD/NGN", "USD/MXN"],
        "base_currency": "USD", 
        "note": "More pairs can be added on demand"
    }

@app.post("/predict", response_model=PredictionResponse)
async def predict_hedge_ratio(request: PredictionRequest):
    """
    Predict optimal hedge ratio using temporal-fractal analysis
    """
    if not request.historical_rates:
        raise HTTPException(status_code=400, detail="Historical rates are required")
    
    if request.now_rate <= 0:
        raise HTTPException(status_code=400, detail="Current rate must be positive")
    
    if request.pair not in ["USD/INR", "USD/PHP", "USD/NGN", "USD/MXN"]:
        raise HTTPException(status_code=400, detail="Unsupported currency pair")
    
    return predictor.predict_hedge_ratio(request)

@app.get("/test")
async def test_prediction():
    """Test endpoint with sample data"""
    sample_request = PredictionRequest(
        pair="USD/INR",
        now_rate=83.42,
        historical_rates=[83.1, 83.3, 83.0, 83.5, 83.4, 83.2, 83.6],
        pool_liquidity={"stable_usdc": 120000, "alt_eth": 500},
        fees_bps={"swap": 20, "withdraw": 10},
        risk_pref="medium",
        horizon_hours=24
    )
    
    return predictor.predict_hedge_ratio(sample_request)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
