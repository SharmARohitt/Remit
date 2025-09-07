import { expect } from "chai";
import { ethers } from "hardhat";
import { RemitHedgingPool, OracleMock } from "../typechain-types";
import { SignerWithAddress } from "@nomicfoundation/hardhat-ethers/signers";
import { loadFixture } from "@nomicfoundation/hardhat-network-helpers";

describe("ReMiT Smart Contracts", function () {
  let remitPool: RemitHedgingPool;
  let oracle: OracleMock;
  let mockUSDC: any;
  let admin: SignerWithAddress;
  let orchestrator: SignerWithAddress;
  let sender: SignerWithAddress;
  let recipient: SignerWithAddress;

  async function deployFixture() {
    const [admin, orchestrator, sender, recipient] = await ethers.getSigners();

    // Deploy mock USDC
    const MockERC20 = await ethers.getContractFactory("MockERC20");
    const mockUSDC = await MockERC20.deploy("Mock USDC", "USDC", 6);
    await mockUSDC.waitForDeployment();

    // Deploy Oracle Mock
    const OracleMock = await ethers.getContractFactory("OracleMock");
    const oracle = await OracleMock.deploy();
    await oracle.waitForDeployment();

    // Setup price feeds
    await oracle.addPriceFeed("USD/INR", 8342000000); // 83.42 INR per USD

    // Deploy RemitHedgingPool
    const RemitHedgingPool = await ethers.getContractFactory("RemitHedgingPool");
    const remitPool = await RemitHedgingPool.deploy(
      await mockUSDC.getAddress(),
      admin.address,
      orchestrator.address,
      8000 // 80% default hedge
    );
    await remitPool.waitForDeployment();

    // Mint USDC to sender
    await mockUSDC.mint(sender.address, ethers.parseUnits("10000", 6));

    return { remitPool, oracle, mockUSDC, admin, orchestrator, sender, recipient };
  }

  beforeEach(async function () {
    ({ remitPool, oracle, mockUSDC, admin, orchestrator, sender, recipient } = await loadFixture(deployFixture));
  });

  describe("Deployment", function () {
    it("Should set the correct admin and orchestrator", async function () {
      expect(await remitPool.hasRole(await remitPool.DEFAULT_ADMIN_ROLE(), admin.address)).to.be.true;
      expect(await remitPool.hasRole(await remitPool.ORCHESTRATOR_ROLE(), orchestrator.address)).to.be.true;
    });

    it("Should set the correct default hedge ratio", async function () {
      expect(await remitPool.defaultHedgeBps()).to.equal(8000);
    });

    it("Should set the correct stable token", async function () {
      expect(await remitPool.stableToken()).to.equal(await mockUSDC.getAddress());
    });
  });

  describe("Oracle Mock", function () {
    it("Should return correct price for USD/INR", async function () {
      const price = await oracle.latestAnswer("USD/INR");
      expect(price).to.equal(8342000000);
    });

    it("Should update price correctly", async function () {
      await oracle.setPrice("USD/INR", 8400000000);
      const price = await oracle.latestAnswer("USD/INR");
      expect(price).to.equal(8400000000);
    });

    it("Should maintain price history", async function () {
      await oracle.setPrice("USD/INR", 8400000000);
      await oracle.setPrice("USD/INR", 8350000000);
      
      const history = await oracle.getPriceHistory("USD/INR");
      expect(history.length).to.equal(3); // Initial + 2 updates
      expect(history[2]).to.equal(8350000000);
    });
  });

  describe("Deposits", function () {
    const depositAmount = ethers.parseUnits("1000", 6); // 1000 USDC
    const depositRef = ethers.keccak256(ethers.toUtf8Bytes("test-deposit-1"));

    beforeEach(async function () {
      // Approve USDC spending
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
    });

    it("Should create a deposit successfully", async function () {
      await expect(
        remitPool.connect(sender).deposit(
          depositRef,
          recipient.address,
          depositAmount,
          "INR",
          1 // medium risk
        )
      ).to.emit(remitPool, "Deposited")
        .withArgs(depositRef, sender.address, recipient.address, depositAmount, 8000, "INR", 1);

      const deposit = await remitPool.getDeposit(depositRef);
      expect(deposit.sender).to.equal(sender.address);
      expect(deposit.recipient).to.equal(recipient.address);
      expect(deposit.amount).to.equal(depositAmount);
      expect(deposit.destCurrency).to.equal("INR");
      expect(deposit.riskProfile).to.equal(1);
      expect(deposit.claimed).to.be.false;
    });

    it("Should fail if deposit ref already exists", async function () {
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
      
      await expect(
        remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1)
      ).to.be.revertedWithCustomError(remitPool, "RefExists");
    });

    it("Should fail with invalid risk profile", async function () {
      await expect(
        remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 3)
      ).to.be.revertedWithCustomError(remitPool, "InvalidRiskProfile");
    });

    it("Should update pool statistics", async function () {
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
      
      expect(await remitPool.totalPoolValue()).to.equal(depositAmount);
      expect(await remitPool.totalDeposits()).to.equal(1);
      expect(await remitPool.getUserDepositCount(sender.address)).to.equal(1);
      expect(await remitPool.getCurrencyVolume("INR")).to.equal(depositAmount);
    });
  });

  describe("Hedge Management", function () {
    const depositAmount = ethers.parseUnits("1000", 6);
    const depositRef = ethers.keccak256(ethers.toUtf8Bytes("test-deposit-hedge"));

    beforeEach(async function () {
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
    });

    it("Should allow orchestrator to set hedge ratio", async function () {
      const newHedgeBps = 7500; // 75%
      const aiConfidence = 8500; // 85%

      await expect(
        remitPool.connect(orchestrator).setHedgeBps(depositRef, newHedgeBps, aiConfidence)
      ).to.emit(remitPool, "HedgeUpdated")
        .withArgs(depositRef, newHedgeBps, 8000, aiConfidence);

      const deposit = await remitPool.getDeposit(depositRef);
      expect(deposit.hedgeBps).to.equal(newHedgeBps);
    });

    it("Should reject hedge ratio > 100%", async function () {
      await expect(
        remitPool.connect(orchestrator).setHedgeBps(depositRef, 10001, 8500)
      ).to.be.revertedWithCustomError(remitPool, "InvalidHedgeRatio");
    });

    it("Should reject non-orchestrator setting hedge", async function () {
      await expect(
        remitPool.connect(sender).setHedgeBps(depositRef, 7500, 8500)
      ).to.be.revertedWith("AccessControl:");
    });

    it("Should update pool statistics on hedge", async function () {
      await remitPool.connect(orchestrator).setHedgeBps(depositRef, 7500, 8500);
      
      const stats = await remitPool.getPoolStats();
      expect(stats.totalHedged).to.equal(1);
      expect(stats.avgHedgeRatio).to.equal(7500);
    });
  });

  describe("Claims", function () {
    const depositAmount = ethers.parseUnits("1000", 6);
    const depositRef = ethers.keccak256(ethers.toUtf8Bytes("test-deposit-claim"));
    const hedgeBps = 7500; // 75%

    beforeEach(async function () {
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
      await remitPool.connect(orchestrator).setHedgeBps(depositRef, hedgeBps, 8500);
    });

    it("Should allow recipient to claim funds", async function () {
      const expectedPayout = (depositAmount * BigInt(hedgeBps)) / BigInt(10000);
      
      await expect(
        remitPool.connect(recipient).claim(depositRef)
      ).to.emit(remitPool, "Claimed")
        .withArgs(depositRef, recipient.address, expectedPayout, depositAmount, expect.any);

      const recipientBalance = await mockUSDC.balanceOf(recipient.address);
      expect(recipientBalance).to.equal(expectedPayout);

      const deposit = await remitPool.getDeposit(depositRef);
      expect(deposit.claimed).to.be.true;
    });

    it("Should reject claim by non-recipient", async function () {
      await expect(
        remitPool.connect(sender).claim(depositRef)
      ).to.be.revertedWithCustomError(remitPool, "UnauthorizedClaim");
    });

    it("Should reject double claim", async function () {
      await remitPool.connect(recipient).claim(depositRef);
      
      await expect(
        remitPool.connect(recipient).claim(depositRef)
      ).to.be.revertedWithCustomError(remitPool, "AlreadyClaimed");
    });

    it("Should update pool statistics on claim", async function () {
      await remitPool.connect(recipient).claim(depositRef);
      
      const stats = await remitPool.getPoolStats();
      expect(stats.totalClaimed).to.equal(1);
      expect(stats.successRate).to.equal(10000); // 100% (1/1 * 10000)
    });
  });

  describe("Claim Status Check", function () {
    const depositAmount = ethers.parseUnits("1000", 6);
    const depositRef = ethers.keccak256(ethers.toUtf8Bytes("test-deposit-status"));
    const hedgeBps = 8000;

    beforeEach(async function () {
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
    });

    it("Should return correct claim status for unclaimed deposit", async function () {
      const [exists, claimable, amount] = await remitPool.checkClaimStatus(depositRef);
      const expectedAmount = (depositAmount * BigInt(hedgeBps)) / BigInt(10000);
      
      expect(exists).to.be.true;
      expect(claimable).to.be.true;
      expect(amount).to.equal(expectedAmount);
    });

    it("Should return correct claim status after claim", async function () {
      await remitPool.connect(recipient).claim(depositRef);
      
      const [exists, claimable, amount] = await remitPool.checkClaimStatus(depositRef);
      
      expect(exists).to.be.true;
      expect(claimable).to.be.false;
      expect(amount).to.equal(0);
    });

    it("Should return false for non-existent deposit", async function () {
      const fakeRef = ethers.keccak256(ethers.toUtf8Bytes("fake-ref"));
      const [exists, claimable, amount] = await remitPool.checkClaimStatus(fakeRef);
      
      expect(exists).to.be.false;
      expect(claimable).to.be.false;
      expect(amount).to.equal(0);
    });
  });

  describe("Emergency Functions", function () {
    const depositAmount = ethers.parseUnits("1000", 6);
    const depositRef = ethers.keccak256(ethers.toUtf8Bytes("test-emergency"));

    beforeEach(async function () {
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
      await remitPool.connect(sender).deposit(depositRef, recipient.address, depositAmount, "INR", 1);
    });

    it("Should allow admin to emergency withdraw", async function () {
      await expect(
        remitPool.connect(admin).emergencyWithdraw(depositRef, "Test emergency")
      ).to.emit(remitPool, "EmergencyWithdraw")
        .withArgs(depositRef, recipient.address, depositAmount, "Test emergency");

      const recipientBalance = await mockUSDC.balanceOf(recipient.address);
      expect(recipientBalance).to.equal(depositAmount);
    });

    it("Should allow admin to pause contract", async function () {
      await remitPool.connect(admin).pause();
      
      await expect(
        remitPool.connect(sender).deposit(
          ethers.keccak256(ethers.toUtf8Bytes("new-deposit")),
          recipient.address,
          depositAmount,
          "INR",
          1
        )
      ).to.be.revertedWith("Pausable: paused");
    });

    it("Should allow admin to unpause contract", async function () {
      await remitPool.connect(admin).pause();
      await remitPool.connect(admin).unpause();
      
      await mockUSDC.connect(sender).approve(await remitPool.getAddress(), depositAmount);
      
      await expect(
        remitPool.connect(sender).deposit(
          ethers.keccak256(ethers.toUtf8Bytes("new-deposit")),
          recipient.address,
          depositAmount,
          "INR",
          1
        )
      ).to.not.be.reverted;
    });
  });

  describe("Admin Functions", function () {
    it("Should allow admin to update default hedge ratio", async function () {
      const newDefaultBps = 7000; // 70%
      
      await remitPool.connect(admin).setDefaultHedgeBps(newDefaultBps);
      expect(await remitPool.defaultHedgeBps()).to.equal(newDefaultBps);
    });

    it("Should reject invalid default hedge ratio", async function () {
      await expect(
        remitPool.connect(admin).setDefaultHedgeBps(10001)
      ).to.be.revertedWithCustomError(remitPool, "InvalidHedgeRatio");
    });
  });
});
