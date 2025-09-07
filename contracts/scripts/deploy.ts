import { ethers } from "hardhat";
import { run } from "hardhat";
import { Contract } from "ethers";
import * as fs from "fs";
import * as path from "path";

async function main() {
  console.log("🚀 Deploying ReMiT contracts to Arbitrum...");
  
  const [deployer] = await ethers.getSigners();
  const network = await ethers.provider.getNetwork();
  
  console.log("📝 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)));
  console.log("🌐 Network:", network.name, "Chain ID:", network.chainId);

  // Get USDC address for the network
  let usdcAddress: string;
  if (network.chainId === 421614n) { // Arbitrum Sepolia
    usdcAddress = process.env.USDC_SEPOLIA || "0x75faf114eafb1BDbe2F0316DF893fd58CF46885A";
  } else if (network.chainId === 42161n) { // Arbitrum One
    usdcAddress = process.env.USDC_ARBITRUM || "0xaf88d065e77c8cC2239327C5EDb3A432268e5831";
  } else {
    // For local testing, deploy a mock USDC
    console.log("📋 Deploying mock USDC for local testing...");
    const MockUSDC = await ethers.getContractFactory("MockERC20");
    const mockUSDC = await MockUSDC.deploy("Mock USDC", "USDC", 6);
    await mockUSDC.waitForDeployment();
    usdcAddress = await mockUSDC.getAddress();
    console.log("✅ Mock USDC deployed to:", usdcAddress);
  }

  // Deploy OracleMock first
  console.log("📊 Deploying OracleMock...");
  const OracleMock = await ethers.getContractFactory("OracleMock");
  const oracle = await OracleMock.deploy();
  await oracle.waitForDeployment();
  const oracleAddress = await oracle.getAddress();
  console.log("✅ OracleMock deployed to:", oracleAddress);

  // Initialize price feeds
  console.log("💱 Setting up price feeds...");
  await oracle.addPriceFeed("USD/INR", 8342000000); // 83.42 INR per USD (8 decimals)
  await oracle.addPriceFeed("USD/PHP", 5650000000); // 56.50 PHP per USD
  await oracle.addPriceFeed("USD/NGN", 78500000000); // 785.00 NGN per USD
  await oracle.addPriceFeed("USD/MXN", 1720000000); // 17.20 MXN per USD
  console.log("✅ Price feeds initialized");

  // Deploy RemitHedgingPool
  console.log("🏦 Deploying RemitHedgingPool...");
  const RemitHedgingPool = await ethers.getContractFactory("RemitHedgingPool");
  const defaultHedgeBps = 8000; // 80% default hedge ratio
  
  const remitPool = await RemitHedgingPool.deploy(
    usdcAddress,
    deployer.address, // admin
    deployer.address, // orchestrator (same as admin for demo)
    defaultHedgeBps
  );
  await remitPool.waitForDeployment();
  const poolAddress = await remitPool.getAddress();
  console.log("✅ RemitHedgingPool deployed to:", poolAddress);

  // Verify contracts (if on public network)
  if (network.chainId === 421614n || network.chainId === 42161n) {
    console.log("⏳ Waiting before verification...");
    await new Promise(resolve => setTimeout(resolve, 30000)); // Wait 30 seconds

    try {
      console.log("🔍 Verifying OracleMock...");
      await run("verify:verify", {
        address: oracleAddress,
        constructorArguments: [],
      });
      console.log("✅ OracleMock verified");

      console.log("🔍 Verifying RemitHedgingPool...");
      await run("verify:verify", {
        address: poolAddress,
        constructorArguments: [usdcAddress, deployer.address, deployer.address, defaultHedgeBps],
      });
      console.log("✅ RemitHedgingPool verified");
    } catch (error) {
      console.log("⚠️ Verification failed:", error);
    }
  }

  // Save deployment addresses
  const deploymentInfo = {
    network: network.name,
    chainId: network.chainId.toString(),
    timestamp: new Date().toISOString(),
    deployer: deployer.address,
    contracts: {
      RemitHedgingPool: poolAddress,
      OracleMock: oracleAddress,
      USDC: usdcAddress,
    },
    configuration: {
      defaultHedgeBps,
      supportedCurrencies: ["INR", "PHP", "NGN", "MXN"],
    },
  };

  console.log("\n📋 Deployment Summary:");
  console.log("==========================================");
  console.log(`🏦 RemitHedgingPool: ${poolAddress}`);
  console.log(`📊 OracleMock: ${oracleAddress}`);
  console.log(`💰 USDC Token: ${usdcAddress}`);
  console.log(`⚙️ Default Hedge Ratio: ${defaultHedgeBps / 100}%`);
  console.log(`🌐 Network: ${network.name} (${network.chainId})`);
  console.log("==========================================");

  // Write deployment info to file
  const deployDir = path.join(process.cwd(), "deployments");
  if (!fs.existsSync(deployDir)) {
    fs.mkdirSync(deployDir, { recursive: true });
  }
  
  const filename = `deployment-${network.chainId}-${Date.now()}.json`;
  fs.writeFileSync(
    path.join(deployDir, filename),
    JSON.stringify(deploymentInfo, null, 2)
  );
  
  fs.writeFileSync(
    path.join(deployDir, `latest-${network.chainId}.json`),
    JSON.stringify(deploymentInfo, null, 2)
  );

  console.log(`💾 Deployment info saved to: deployments/${filename}`);
  console.log("\n🎉 Deployment completed successfully!");
  
  return deploymentInfo;
}

// Handle both direct execution and imported execution
if (require.main === module) {
  main().catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exitCode = 1;
  });
}

export default main;
