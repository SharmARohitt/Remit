# ReMiT AI Service

## Setup

1. Install Python 3.9+
2. Create virtual environment:
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```

## Run

Development:
```bash
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Production:
```bash
python -m uvicorn app.main:app --host 0.0.0.0 --port 8000
```

## API Endpoints

- `GET /` - Service info
- `GET /health` - Health check
- `POST /predict` - Main hedge prediction endpoint
- `GET /currencies` - Supported currency pairs
- `GET /risk-profiles` - Risk profile information

## Example Request

```json
{
  "pair": "USD/INR",
  "now_rate": 83.42,
  "historical_rates": [83.1, 83.3, 83.0, 83.5, 83.4],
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
