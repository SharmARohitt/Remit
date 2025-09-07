# Deployment Guide for ReMiT Platform

## Prerequisites

### Required Accounts & Services
- [ ] Ethereum wallet with private key
- [ ] Arbitrum Sepolia ETH for gas
- [ ] MongoDB Atlas account (or local MongoDB)
- [ ] Alchemy/Infura RPC access (optional)
- [ ] Domain name for production (optional)

### Local Development Setup
- [ ] Node.js 18+ installed
- [ ] Python 3.9+ installed
- [ ] Git installed
- [ ] MetaMask browser extension

## Step-by-Step Deployment

### 1. Smart Contract Deployment

#### Arbitrum Sepolia (Testnet)
```bash
cd contracts
npm install
cp .env.example .env
```

Edit `.env` file:
```bash
DEPLOYER_PRIVKEY=your_private_key_here
ARB_SEPOLIA_RPC=https://sepolia-rollup.arbitrum.io/rpc
ARBISCAN_API_KEY=your_arbiscan_api_key
USDC_SEPOLIA=0x75faf114eafb1BDbe2F0316DF893fd58CF46885A
```

Deploy contracts:
```bash
npm run compile
npm run test
npm run deploy:sepolia
```

**Expected Output:**
```
🚀 Deploying ReMiT contracts to Arbitrum...
✅ OracleMock deployed to: 0x1234...
✅ RemitHedgingPool deployed to: 0x5678...
💾 Deployment info saved to: deployments/latest-421614.json
```

#### Arbitrum One (Production)
```bash
# Update .env for mainnet
DEPLOYER_PRIVKEY=your_mainnet_private_key
ARB_ONE_RPC=https://arb1.arbitrum.io/rpc
USDC_ARBITRUM=0xaf88d065e77c8cC2239327C5EDb3A432268e5831

npm run deploy:mainnet
```

### 2. Backend API Deployment

#### Local Development
```bash
cd backend
npm install
cp .env.example .env
```

Edit `.env` file:
```bash
PORT=3001
NODE_ENV=development
MONGODB_URI=mongodb://localhost:27017/remit-db
RPC_URL_SEPOLIA=https://sepolia-rollup.arbitrum.io/rpc
REMIT_POOL_ADDRESS=0x5678...  # From contract deployment
ORCHESTRATOR_PRIVATE_KEY=your_private_key_here
AI_SERVICE_URL=http://localhost:8000
```

Start development server:
```bash
npm run dev
```

#### Production (Railway)
1. Create Railway account at https://railway.app
2. Connect GitHub repository
3. Create new project from GitHub repo
4. Add environment variables in Railway dashboard
5. Deploy backend service

Environment variables for Railway:
```bash
PORT=3001
NODE_ENV=production
MONGODB_URI=mongodb+srv://user:pass@cluster.mongodb.net/remit-prod
RPC_URL_ARBITRUM=https://arb1.arbitrum.io/rpc
REMIT_POOL_ADDRESS=0x5678...
ORCHESTRATOR_PRIVATE_KEY=your_production_private_key
AI_SERVICE_URL=https://your-ai-service.railway.app
CORS_ORIGIN=https://your-frontend-domain.com
```

### 3. AI Service Deployment

#### Local Development
```bash
cd ai-service
python -m venv venv
source venv/bin/activate  # Windows: venv\Scripts\activate
pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

#### Production (Railway/Google Cloud Run)

**Railway:**
1. Create new Railway project
2. Deploy from GitHub repository (ai-service folder)
3. Railway will auto-detect Python and use requirements.txt
4. Service will be available at https://your-service.railway.app

**Google Cloud Run:**
Create `Dockerfile` in `ai-service/`:
```dockerfile
FROM python:3.9-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install -r requirements.txt
COPY app/ ./app/
EXPOSE 8000
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
```

Deploy:
```bash
gcloud run deploy remit-ai-service \
  --source . \
  --platform managed \
  --region us-central1 \
  --allow-unauthenticated
```

### 4. Frontend Deployment

#### Local Development
```bash
cd frontend
npm install
cp .env.example .env.local
```

Edit `.env.local`:
```bash
NEXT_PUBLIC_API_URL=http://localhost:3001
NEXT_PUBLIC_REMIT_POOL_ADDRESS=0x5678...
NEXT_PUBLIC_USDC_ADDRESS=0x75faf114eafb1BDbe2F0316DF893fd58CF46885A
NEXT_PUBLIC_NETWORK=arbitrumSepolia
NEXT_PUBLIC_CHAIN_ID=421614
```

Start development:
```bash
npm run dev
```

#### Production (Vercel)
1. Create Vercel account at https://vercel.com
2. Connect GitHub repository
3. Import project (auto-detects Next.js)
4. Add environment variables in Vercel dashboard
5. Deploy

Production environment variables:
```bash
NEXT_PUBLIC_API_URL=https://your-backend.railway.app
NEXT_PUBLIC_REMIT_POOL_ADDRESS=0x5678...
NEXT_PUBLIC_USDC_ADDRESS=0xaf88d065e77c8cC2239327C5EDb3A432268e5831
NEXT_PUBLIC_NETWORK=arbitrumOne
NEXT_PUBLIC_CHAIN_ID=42161
NEXT_PUBLIC_ARBISCAN_URL=https://arbiscan.io
```

### 5. Database Setup

#### MongoDB Atlas (Recommended)
1. Create account at https://cloud.mongodb.com
2. Create new cluster (free tier available)
3. Create database user with read/write permissions
4. Whitelist IP addresses (0.0.0.0/0 for development)
5. Get connection string
6. Update backend .env with connection string

#### Local MongoDB (Development)
```bash
# Install MongoDB locally
brew install mongodb/brew/mongodb-community  # macOS
# or follow installation guide for your OS

# Start MongoDB
brew services start mongodb-community

# Connection string for local:
MONGODB_URI=mongodb://localhost:27017/remit-db
```

## Environment Configuration

### Contract Addresses
After deploying contracts, update all services with correct addresses:

1. **Backend**: Update `REMIT_POOL_ADDRESS` in .env
2. **Frontend**: Update `NEXT_PUBLIC_REMIT_POOL_ADDRESS` in .env.local
3. **AI Service**: No changes needed (stateless)

### Network Configuration
Ensure all services point to the same network:

**Sepolia Testnet:**
- Chain ID: 421614
- RPC: https://sepolia-rollup.arbitrum.io/rpc
- Explorer: https://sepolia.arbiscan.io
- USDC: 0x75faf114eafb1BDbe2F0316DF893fd58CF46885A

**Arbitrum One:**
- Chain ID: 42161
- RPC: https://arb1.arbitrum.io/rpc
- Explorer: https://arbiscan.io
- USDC: 0xaf88d065e77c8cC2239327C5EDb3A432268e5831

## Testing Deployment

### 1. Smart Contract Testing
```bash
cd contracts
npm run test
# Expected: All tests pass
```

### 2. Backend API Testing
```bash
curl http://localhost:3001/api/health
# Expected: {"success": true, "data": {"status": "healthy"}}
```

### 3. AI Service Testing
```bash
curl http://localhost:8000/health
# Expected: {"status": "healthy"}
```

### 4. Frontend Testing
1. Open http://localhost:3000
2. Connect MetaMask to Arbitrum Sepolia
3. Try creating a test deposit
4. Verify all components load correctly

### 5. End-to-End Flow Testing
1. **Frontend**: Create deposit with test amount
2. **Backend**: Verify deposit event is captured
3. **AI Service**: Confirm hedge calculation triggers
4. **Contract**: Check hedge ratio is set on-chain
5. **Claim**: Test recipient claiming process

## Production Checklist

### Security
- [ ] Smart contracts audited
- [ ] Private keys stored securely (not in .env files)
- [ ] API rate limiting enabled
- [ ] CORS properly configured
- [ ] HTTPS enabled for all services
- [ ] Input validation on all endpoints

### Performance
- [ ] Database indexes created
- [ ] CDN configured for frontend assets
- [ ] API response caching implemented
- [ ] Error monitoring setup (Sentry)
- [ ] Performance monitoring setup

### Monitoring
- [ ] Uptime monitoring for all services
- [ ] Smart contract event monitoring
- [ ] Database health checks
- [ ] Alert system for critical failures
- [ ] Analytics tracking implemented

### Documentation
- [ ] API documentation updated
- [ ] User guides created
- [ ] Admin documentation written
- [ ] Troubleshooting guide prepared

## Troubleshooting

### Common Issues

**Contract deployment fails:**
- Check you have enough ETH for gas
- Verify private key is correct
- Ensure RPC URL is accessible

**Backend can't connect to contract:**
- Verify contract address is correct
- Check RPC URL in backend .env
- Ensure orchestrator private key has permissions

**AI service returns errors:**
- Check Python dependencies are installed
- Verify FastAPI is running on correct port
- Test with simple curl request

**Frontend wallet connection issues:**
- Ensure MetaMask is on correct network
- Check contract addresses in environment variables
- Verify WalletConnect project ID is set

**Database connection fails:**
- Check MongoDB URI format
- Verify database user permissions
- Ensure IP address is whitelisted

### Logs and Debugging

**Smart Contract Events:**
```bash
# Monitor events in real-time
npx hardhat run scripts/monitor-events.ts --network arbitrumSepolia
```

**Backend Logs:**
```bash
# Set LOG_LEVEL=debug in .env for detailed logs
npm run dev
```

**AI Service Logs:**
```bash
# Run with debug logging
LOG_LEVEL=DEBUG python -m uvicorn app.main:app --reload
```

## Support

For deployment issues or questions:
- 📧 Email: deployment@remit.dev
- 💬 Discord: https://discord.gg/remit
- 📖 Docs: https://docs.remit.dev
- 🐛 Issues: https://github.com/remit-platform/remit/issues
