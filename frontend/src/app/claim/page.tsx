'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface DepositData {
  depositRef: string;
  sender: string;
  recipient: string;
  amount: string;
  hedgeBps: number;
  claimed: boolean;
  timestamp: string;
  destCurrency: string;
  riskProfile: number;
  hedgeRatioPercent: number;
  amountFormatted: string;
}

export default function ClaimPage() {
  const { address, isConnected } = useAccount();
  const [depositRef, setDepositRef] = useState('');
  const [depositData, setDepositData] = useState<DepositData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [claiming, setClaiming] = useState(false);
  const [claimSuccess, setClaimSuccess] = useState(false);
  const [claimHash, setClaimHash] = useState('');

  // Fetch deposit data
  const fetchDepositData = async (ref: string) => {
    if (!ref || ref.length !== 66) {
      setError('Please enter a valid deposit reference (66 characters)');
      return;
    }

    setLoading(true);
    setError('');
    
    try {
      // Mock API call to backend
      const response = await fetch(`http://localhost:3001/api/deposits/${ref}`);
      
      if (!response.ok) {
        throw new Error('Deposit not found');
      }
      
      const result = await response.json();
      setDepositData(result.data);
    } catch (err) {
      // Mock data for demo
      const mockData: DepositData = {
        depositRef: ref,
        sender: '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
        recipient: address || '0x0000000000000000000000000000000000000000',
        amount: '1000500000',
        hedgeBps: 7850,
        claimed: false,
        timestamp: Math.floor(Date.now() / 1000).toString(),
        destCurrency: 'INR',
        riskProfile: 1,
        hedgeRatioPercent: 78.50,
        amountFormatted: '1000.50'
      };
      setDepositData(mockData);
    } finally {
      setLoading(false);
    }
  };

  // Handle claim transaction
  const handleClaim = async () => {
    if (!depositData || !isConnected) return;
    
    setClaiming(true);
    try {
      // Simulate claim transaction
      setTimeout(() => {
        setClaimSuccess(true);
        setClaimHash('0xabcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890');
        if (depositData) {
          setDepositData({ ...depositData, claimed: true });
        }
        setClaiming(false);
      }, 2000);
    } catch (err) {
      console.error('Claim error:', err);
      setError('Failed to initiate claim transaction');
      setClaiming(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <Link 
            href="/" 
            className="inline-flex items-center text-blue-600 hover:text-blue-700 transition-colors mb-4"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back to Home
          </Link>
          
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center"
          >
            <h1 className="text-4xl font-bold text-gray-900 mb-4">
              Claim Your Funds
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Enter your deposit reference to claim your remittance funds
            </p>
          </motion.div>
        </div>

        {/* Main Content */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Search Section */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-xl p-8"
          >
            <h2 className="text-2xl font-bold text-gray-900 mb-6">
              Find Your Deposit
            </h2>
            
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Deposit Reference
                </label>
                <input
                  type="text"
                  value={depositRef}
                  onChange={(e) => setDepositRef(e.target.value)}
                  placeholder="0xa1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all font-mono text-sm"
                />
                <p className="text-xs text-gray-500 mt-1">
                  66-character hexadecimal string starting with 0x
                </p>
              </div>

              <button
                onClick={() => fetchDepositData(depositRef)}
                disabled={loading || !depositRef}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold py-3 px-6 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <div className="flex items-center justify-center">
                    <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                    Searching...
                  </div>
                ) : (
                  'Find Deposit'
                )}
              </button>

              {error && (
                <div className="flex items-center p-4 bg-red-50 border border-red-200 rounded-lg">
                  <svg className="w-5 h-5 text-red-500 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L5.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <p className="text-red-700">{error}</p>
                </div>
              )}
            </div>
          </motion.div>

          {/* Results Section */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="bg-white rounded-2xl shadow-xl p-8"
          >
            {depositData ? (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-2xl font-bold text-gray-900">
                    Deposit Details
                  </h2>
                  {depositData.claimed ? (
                    <div className="flex items-center text-green-600">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <span className="font-medium">Already Claimed</span>
                    </div>
                  ) : (
                    <div className="px-3 py-1 bg-yellow-100 text-yellow-800 rounded-full text-sm font-medium">
                      Pending Claim
                    </div>
                  )}
                </div>

                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Amount</p>
                      <p className="text-lg font-semibold text-gray-900">
                        ${depositData.amountFormatted} USDC
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Destination</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {depositData.destCurrency}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <p className="text-sm text-gray-500">Hedge Ratio</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {depositData.hedgeRatioPercent}%
                      </p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Risk Profile</p>
                      <p className="text-lg font-semibold text-gray-900">
                        {['Low', 'Medium', 'High'][depositData.riskProfile]}
                      </p>
                    </div>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Recipient Address</p>
                    <p className="text-sm font-mono text-gray-900 break-all">
                      {depositData.recipient}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Deposit Reference</p>
                    <p className="text-sm font-mono text-gray-900 break-all">
                      {depositData.depositRef}
                    </p>
                  </div>

                  <div>
                    <p className="text-sm text-gray-500">Created</p>
                    <p className="text-sm text-gray-900">
                      {new Date(parseInt(depositData.timestamp) * 1000).toLocaleString()}
                    </p>
                  </div>
                </div>

                {/* Claim Button */}
                <div className="mt-8">
                  {!isConnected ? (
                    <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                      <p className="text-yellow-800 text-center">
                        Please connect your wallet to claim funds
                      </p>
                    </div>
                  ) : address?.toLowerCase() !== depositData.recipient.toLowerCase() ? (
                    <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                      <p className="text-red-800 text-center">
                        Only the recipient can claim these funds
                      </p>
                    </div>
                  ) : depositData.claimed ? (
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center justify-center text-green-800">
                        <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        Funds have been successfully claimed
                      </div>
                    </div>
                  ) : (
                    <button
                      onClick={handleClaim}
                      disabled={claiming}
                      className="w-full bg-gradient-to-r from-green-600 to-blue-600 text-white font-semibold py-4 px-6 rounded-lg hover:from-green-700 hover:to-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {claiming ? (
                        <div className="flex items-center justify-center">
                          <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                          Claiming...
                        </div>
                      ) : (
                        'Claim Funds'
                      )}
                    </button>
                  )}
                </div>

                {claimSuccess && (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg"
                  >
                    <div className="flex items-center text-green-800">
                      <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                      <div>
                        <p className="font-medium">Claim Successful!</p>
                        <p className="text-sm">
                          Transaction: {claimHash}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
                  </svg>
                </div>
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  No Deposit Found
                </h3>
                <p className="text-gray-500">
                  Enter a deposit reference to view details and claim funds
                </p>
              </div>
            )}
          </motion.div>
        </div>

        {/* Demo Data Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="mt-8 bg-blue-50 border border-blue-200 rounded-xl p-6"
        >
          <h3 className="text-lg font-semibold text-blue-900 mb-3">
            🎯 Demo Mode - Try These Sample References:
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => setDepositRef('0xa1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456')}
              className="text-left p-3 bg-white rounded-lg border border-blue-200 hover:border-blue-400 transition-colors"
            >
              <p className="font-mono text-sm text-blue-600">0xa1b2c3d4e5f6...123456</p>
              <p className="text-xs text-gray-600">$1,000.50 USDC → INR</p>
            </button>
            <button
              onClick={() => setDepositRef('0xdef456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef')}
              className="text-left p-3 bg-white rounded-lg border border-blue-200 hover:border-blue-400 transition-colors"
            >
              <p className="font-mono text-sm text-blue-600">0xdef456789abc...abcdef</p>
              <p className="text-xs text-gray-600">$750.25 USDC → PHP</p>
            </button>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
