# ReMiT API Documentation

## Overview

The ReMiT API provides endpoints for managing cross-border remittances with AI-powered FX hedging. The API is built with Node.js/Express and provides RESTful endpoints with real-time WebSocket updates.

**Base URLs:**
- Development: `http://localhost:3001`
- Production: `https://api.remit.dev`

**Authentication:** Currently open for hackathon demo. Production will implement JWT-based auth.

## Endpoints

### Health Check

#### GET /api/health
Check API service health and status.

**Response:**
```json
{
  "success": true,
  "data": {
    "status": "healthy",
    "timestamp": "2024-01-15T10:30:00.000Z",
    "version": "1.0.0",
    "environment": "development",
    "services": {
      "database": "healthy",
      "blockchain": "healthy",
      "ai": "healthy"
    }
  }
}
```

---

### Deposits

#### POST /api/deposits/create-ref
Create a unique deposit reference for a new remittance.

**Request Body:**
```json
{
  "recipientAddress": "0x742D35Cc6634C0532925a3b8D0C9964F3462d47e",
  "amount": 1000.50,
  "destCurrency": "INR",
  "riskProfile": 1
}
```

**Parameters:**
- `recipientAddress` (string): Valid Ethereum address
- `amount` (number): Amount in USDC (min: 0.01)
- `destCurrency` (string): Destination currency code (`INR`, `PHP`, `NGN`, `MXN`)
- `riskProfile` (integer): Risk preference (0=low, 1=medium, 2=high)

**Response:**
```json
{
  "success": true,
  "data": {
    "depositRef": "0xa1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456",
    "recipientAddress": "0x742D35Cc6634C0532925a3b8D0C9964F3462d47e",
    "amount": 1000.50,
    "destCurrency": "INR",
    "riskProfile": 1,
    "timestamp": 1705316400000
  }
}
```

#### GET /api/deposits/:ref
Get deposit details by reference.

**Parameters:**
- `ref` (string): 66-character deposit reference (0x...)

**Response:**
```json
{
  "success": true,
  "data": {
    "depositRef": "0xa1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456",
    "sender": "0x123...",
    "recipient": "0x742D35Cc6634C0532925a3b8D0C9964F3462d47e",
    "amount": "1000500000",
    "hedgeBps": 7850,
    "claimed": false,
    "timestamp": "1705316400",
    "destCurrency": "INR",
    "exchangeRate": "0",
    "riskProfile": 1,
    "hedgeRatioPercent": 78.50,
    "amountFormatted": "1000.50"
  }
}
```

#### POST /api/deposits/:ref/calculate-hedge
Manually trigger AI hedge calculation for a deposit.

**Parameters:**
- `ref` (string): Deposit reference

**Response:**
```json
{
  "success": true,
  "data": {
    "hedgeRatio": 0.785,
    "confidence": 0.82,
    "explanation": "Multiscale EMA analysis: Strong bearish trend detected, high volatility increases hedge ratio. Final hedge: 78.5% (confidence: 82.0%)",
    "transactionHash": "0xdef456...",
    "gasUsed": "45821"
  }
}
```

#### GET /api/deposits/history/:address
Get deposit history for a specific address.

**Parameters:**
- `address` (string): Ethereum address

**Response:**
```json
{
  "success": true,
  "data": {
    "address": "0x123...",
    "deposits": [
      {
        "depositRef": "0xa1b2c3...",
        "sender": "0x123...",
        "recipient": "0x742...",
        "amount": "1000.50",
        "destCurrency": "INR",
        "riskProfile": 1,
        "blockNumber": 12345678,
        "transactionHash": "0xabc123..."
      }
    ],
    "totalDeposits": 1
  }
}
```

---

### Admin (Protected Routes)

#### GET /api/admin/stats
Get platform statistics and metrics.

**Response:**
```json
{
  "success": true,
  "data": {
    "totalVolume": "2150000.00",
    "totalDeposits": 1247,
    "totalClaimed": 1189,
    "successRate": 95.35,
    "averageHedgeRatio": 78.2,
    "supportedCurrencies": ["INR", "PHP", "NGN", "MXN"],
    "aiPerformance": {
      "accuracy": 89.3,
      "averageConfidence": 81.7,
      "totalPredictions": 1247
    }
  }
}
```

---

### Oracle

#### GET /api/oracle/prices
Get current exchange rates for all supported currencies.

**Response:**
```json
{
  "success": true,
  "data": {
    "timestamp": "2024-01-15T10:30:00.000Z",
    "baseCurrency": "USD",
    "rates": {
      "INR": 83.42,
      "PHP": 56.50,
      "NGN": 785.00,
      "MXN": 17.20
    },
    "source": "oracle_mock"
  }
}
```

---

## WebSocket Events

Connect to WebSocket for real-time updates:

**Connection:** `ws://localhost:3001` (development)

### Events

#### Join Deposit Room
```javascript
socket.emit('join-deposit', depositRef);
```

#### Deposit Events
```javascript
// New deposit created
socket.on('deposit-created', (data) => {
  console.log('New deposit:', data);
});

// Hedge ratio updated
socket.on('hedge-updated', (data) => {
  console.log('Hedge updated:', data);
});

// Funds claimed
socket.on('funds-claimed', (data) => {
  console.log('Funds claimed:', data);
});
```

---

## AI Service API

The AI service runs separately and provides hedge predictions.

**Base URL:** `http://localhost:8000`

### POST /predict
Calculate optimal hedge ratio using AI analysis.

**Request:**
```json
{
  "pair": "USD/INR",
  "now_rate": 83.42,
  "historical_rates": [83.1, 83.3, 83.0, 83.5, 83.4, 83.2, 83.6],
  "pool_liquidity": {
    "stable_usdc": 120000,
    "alt_eth": 500
  },
  "fees_bps": {
    "swap": 20,
    "withdraw": 10
  },
  "risk_pref": "medium",
  "horizon_hours": 24
}
```

**Response:**
```json
{
  "hedge_ratio": 0.785,
  "confidence": 0.82,
  "explain": "Multiscale EMA analysis: Strong bearish trend detected, high volatility increases hedge ratio",
  "signals": {
    "trend": "bearish",
    "trend_strength": 0.8,
    "volatility": 0.024,
    "price_vs_ema_21": -0.012,
    "ema_spread": -0.005
  }
}
```

### GET /health
AI service health check.

**Response:**
```json
{
  "status": "healthy",
  "timestamp": "2024-01-15T10:30:00.000Z",
  "service": "ai-hedging-engine"
}
```

### GET /currencies
Get supported currency pairs.

**Response:**
```json
{
  "supported_pairs": ["USD/INR", "USD/PHP", "USD/NGN", "USD/MXN"],
  "base_currency": "USD",
  "note": "More pairs can be added on demand"
}
```

---

## Error Responses

All endpoints return consistent error responses:

```json
{
  "success": false,
  "error": {
    "message": "Validation failed",
    "statusCode": 400,
    "details": [
      {
        "field": "amount",
        "message": "Amount must be greater than 0.01"
      }
    ]
  }
}
```

### HTTP Status Codes

- `200` - Success
- `400` - Bad Request (validation error)
- `401` - Unauthorized
- `404` - Not Found
- `429` - Too Many Requests (rate limited)
- `500` - Internal Server Error

---

## Rate Limiting

**Default Limits:**
- 100 requests per 15 minutes per IP
- Burst limit: 10 requests per second

**Headers:**
```
X-RateLimit-Limit: 100
X-RateLimit-Remaining: 95
X-RateLimit-Reset: 1705317000
```

---

## Example Usage

### JavaScript/TypeScript

```typescript
// Create deposit reference
async function createDeposit() {
  const response = await fetch('/api/deposits/create-ref', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      recipientAddress: '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
      amount: 1000,
      destCurrency: 'INR',
      riskProfile: 1
    })
  });
  
  const data = await response.json();
  console.log('Deposit ref:', data.data.depositRef);
}

// Get deposit status
async function getDepositStatus(ref: string) {
  const response = await fetch(`/api/deposits/${ref}`);
  const data = await response.json();
  return data.data;
}

// WebSocket connection
const socket = io('http://localhost:3001');
socket.emit('join-deposit', depositRef);
socket.on('hedge-updated', (data) => {
  console.log('New hedge ratio:', data.hedgeRatio);
});
```

### Python

```python
import requests
import json

# Create deposit reference
def create_deposit():
    url = "http://localhost:3001/api/deposits/create-ref"
    payload = {
        "recipientAddress": "0x742D35Cc6634C0532925a3b8D0C9964F3462d47e",
        "amount": 1000,
        "destCurrency": "INR",
        "riskProfile": 1
    }
    
    response = requests.post(url, json=payload)
    data = response.json()
    return data['data']['depositRef']

# Get AI prediction
def get_hedge_prediction():
    url = "http://localhost:8000/predict"
    payload = {
        "pair": "USD/INR",
        "now_rate": 83.42,
        "historical_rates": [83.1, 83.3, 83.0, 83.5, 83.4],
        "pool_liquidity": {"stable_usdc": 120000, "alt_eth": 500},
        "fees_bps": {"swap": 20, "withdraw": 10},
        "risk_pref": "medium",
        "horizon_hours": 24
    }
    
    response = requests.post(url, json=payload)
    return response.json()
```

### cURL

```bash
# Create deposit reference
curl -X POST http://localhost:3001/api/deposits/create-ref \
  -H "Content-Type: application/json" \
  -d '{
    "recipientAddress": "0x742D35Cc6634C0532925a3b8D0C9964F3462d47e",
    "amount": 1000,
    "destCurrency": "INR",
    "riskProfile": 1
  }'

# Get deposit status
curl http://localhost:3001/api/deposits/0xa1b2c3d4...

# Health check
curl http://localhost:3001/api/health
```

---

## Development

### Environment Variables

```bash
# Backend (.env)
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/remit-db
RPC_URL_SEPOLIA=https://sepolia-rollup.arbitrum.io/rpc
REMIT_POOL_ADDRESS=0x...
ORCHESTRATOR_PRIVATE_KEY=0x...
AI_SERVICE_URL=http://localhost:8000
```

### Testing

```bash
# Install dependencies
npm install

# Run tests
npm test

# Test specific endpoint
curl http://localhost:3001/api/health
```

### Local Development

1. Start MongoDB locally
2. Run backend: `npm run dev`
3. Run AI service: `cd ai-service && python -m uvicorn app.main:app --reload --port 8000`
4. Test endpoints with curl or Postman

---

## Production Considerations

### Security
- Implement JWT authentication
- Add request signing for sensitive operations
- Use HTTPS everywhere
- Validate all inputs
- Implement proper CORS policies

### Performance
- Add Redis caching for frequently accessed data
- Implement connection pooling
- Use CDN for static assets
- Monitor response times

### Monitoring
- Add structured logging
- Implement health checks for all dependencies
- Set up alerting for critical failures
- Monitor AI prediction accuracy

---

For questions or support:
- 📧 Email: api@remit.dev
- 📖 Docs: https://docs.remit.dev
- 🐛 Issues: https://github.com/remit-platform/remit/issues
