'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface DepositHistory {
  depositRef: string;
  sender: string;
  recipient: string;
  amount: string;
  destCurrency: string;
  riskProfile: number;
  blockNumber: number;
  transactionHash: string;
  timestamp: string;
  claimed: boolean;
  hedgeRatio: number;
  status: 'pending' | 'claimed' | 'expired';
}

export default function HistoryPage() {
  const { address, isConnected } = useAccount();
  const [deposits, setDeposits] = useState<DepositHistory[]>([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState<'all' | 'pending' | 'claimed'>('all');

  // Mock data for demo
  const mockDeposits: DepositHistory[] = [
    {
      depositRef: '0xa1b2c3d4e5f6789012345678901234567890abcdef1234567890abcdef123456',
      sender: '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
      recipient: '0x8ba1f109551bD432803012645Hac136c7234B7E23',
      amount: '1000.50',
      destCurrency: 'INR',
      riskProfile: 1,
      blockNumber: 12345678,
      transactionHash: '0xabc123def456789abc123def456789abc123def456789abc123def456789abc123',
      timestamp: new Date(Date.now() - 86400000).toISOString(),
      claimed: false,
      hedgeRatio: 78.5,
      status: 'pending'
    },
    {
      depositRef: '0xdef456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef',
      sender: '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
      recipient: '0x9cb2f120662bE432904012646Hac136c8345C8F34',
      amount: '750.25',
      destCurrency: 'PHP',
      riskProfile: 2,
      blockNumber: 12345677,
      transactionHash: '0xdef456789abc123def456789abc123def456789abc123def456789abc123def456',
      timestamp: new Date(Date.now() - 172800000).toISOString(),
      claimed: true,
      hedgeRatio: 65.2,
      status: 'claimed'
    },
    {
      depositRef: '0x789abc123def456789abc123def456789abc123def456789abc123def456789a',
      sender: '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
      recipient: '0xacb3f231773cF543015023657Iac247d9456D9G45',
      amount: '2500.00',
      destCurrency: 'NGN',
      riskProfile: 0,
      blockNumber: 12345676,
      transactionHash: '0x789abc123def456789abc123def456789abc123def456789abc123def456789abc',
      timestamp: new Date(Date.now() - 259200000).toISOString(),
      claimed: true,
      hedgeRatio: 82.1,
      status: 'claimed'
    }
  ];

  useEffect(() => {
    if (isConnected && address) {
      fetchHistory();
    }
  }, [isConnected, address]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      // Mock API call
      setTimeout(() => {
        setDeposits(mockDeposits);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching history:', error);
      setLoading(false);
    }
  };

  const filteredDeposits = deposits.filter(deposit => {
    if (filter === 'all') return true;
    if (filter === 'pending') return !deposit.claimed;
    if (filter === 'claimed') return deposit.claimed;
    return true;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800';
      case 'claimed': return 'bg-green-100 text-green-800';
      case 'expired': return 'bg-red-100 text-red-800';
      default: return 'bg-gray-100 text-gray-800';
    }
  };

  const getRiskProfileText = (profile: number) => {
    const profiles = ['Low', 'Medium', 'High'];
    return profiles[profile] || 'Unknown';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 py-8">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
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
              Transaction History
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              View all your remittance transactions and their current status
            </p>
          </motion.div>
        </div>

        {/* Connection Status */}
        {!isConnected ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center mb-8"
          >
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L5.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-yellow-900 mb-2">
              Connect Your Wallet
            </h3>
            <p className="text-yellow-700">
              Please connect your wallet to view your transaction history
            </p>
          </motion.div>
        ) : (
          <>
            {/* Filter Bar */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6 mb-8"
            >
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div>
                  <h3 className="text-lg font-semibold text-gray-900">
                    Filter Transactions
                  </h3>
                  <p className="text-sm text-gray-600">
                    {filteredDeposits.length} of {deposits.length} transactions
                  </p>
                </div>
                
                <div className="flex gap-2">
                  {['all', 'pending', 'claimed'].map((filterType) => (
                    <button
                      key={filterType}
                      onClick={() => setFilter(filterType as any)}
                      className={`px-4 py-2 rounded-lg font-medium transition-all ${
                        filter === filterType
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                      }`}
                    >
                      {filterType.charAt(0).toUpperCase() + filterType.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
            </motion.div>

            {/* Transactions List */}
            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Loading transactions...</span>
              </div>
            ) : filteredDeposits.length === 0 ? (
              <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="bg-white rounded-xl shadow-lg p-12 text-center"
              >
                <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                  <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                  </svg>
                </div>
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  No Transactions Found
                </h3>
                <p className="text-gray-600 mb-6">
                  {filter === 'all' 
                    ? "You haven't made any remittance transactions yet."
                    : `No ${filter} transactions found.`
                  }
                </p>
                <Link
                  href="/send"
                  className="inline-flex items-center px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
                >
                  Send Your First Remittance
                </Link>
              </motion.div>
            ) : (
              <div className="space-y-4">
                {filteredDeposits.map((deposit, index) => (
                  <motion.div
                    key={deposit.depositRef}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-white rounded-xl shadow-lg p-6 hover:shadow-xl transition-shadow"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      {/* Main Info */}
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-3">
                          <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-purple-500 rounded-full flex items-center justify-center">
                            <svg className="w-5 h-5 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                            </svg>
                          </div>
                          <div>
                            <p className="text-lg font-semibold text-gray-900">
                              ${deposit.amount} USDC → {deposit.destCurrency}
                            </p>
                            <p className="text-sm text-gray-600">
                              {new Date(deposit.timestamp).toLocaleString()}
                            </p>
                          </div>
                        </div>

                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500">Hedge Ratio</p>
                            <p className="font-medium text-gray-900">{deposit.hedgeRatio}%</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Risk Profile</p>
                            <p className="font-medium text-gray-900">{getRiskProfileText(deposit.riskProfile)}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Block</p>
                            <p className="font-medium text-gray-900">#{deposit.blockNumber}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Status</p>
                            <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(deposit.status)}`}>
                              {deposit.status.charAt(0).toUpperCase() + deposit.status.slice(1)}
                            </span>
                          </div>
                        </div>

                        <div className="mt-3 text-xs text-gray-500">
                          <p>Ref: {deposit.depositRef}</p>
                        </div>
                      </div>

                      {/* Action Buttons */}
                      <div className="flex flex-col sm:flex-row gap-2 min-w-fit">
                        <Link
                          href={`/claim?ref=${deposit.depositRef}`}
                          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-center text-sm font-medium"
                        >
                          {deposit.claimed ? 'View Details' : 'Claim Funds'}
                        </Link>
                        <a
                          href={`https://arbiscan.io/tx/${deposit.transactionHash}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-center text-sm font-medium"
                        >
                          View on Explorer
                        </a>
                      </div>
                    </div>
                  </motion.div>
                ))}
              </div>
            )}

            {/* Summary Stats */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
              className="mt-8 bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6"
            >
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Summary</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg p-4">
                  <p className="text-2xl font-bold text-blue-600">
                    ${deposits.reduce((sum, d) => sum + parseFloat(d.amount), 0).toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">Total Volume</p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-2xl font-bold text-green-600">
                    {deposits.filter(d => d.claimed).length}
                  </p>
                  <p className="text-sm text-gray-600">Completed Transactions</p>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <p className="text-2xl font-bold text-yellow-600">
                    {deposits.filter(d => !d.claimed).length}
                  </p>
                  <p className="text-sm text-gray-600">Pending Claims</p>
                </div>
              </div>
            </motion.div>
          </>
        )}
      </div>
    </div>
  );
}
