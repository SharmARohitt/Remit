'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface PlatformStats {
  totalVolume: number;
  totalTransactions: number;
  activeDeposits: number;
  totalHedged: number;
  avgHedgeRatio: number;
  currencies: string[];
  recentActivity: ActivityItem[];
}

interface ActivityItem {
  type: 'deposit' | 'claim' | 'hedge' | 'alert';
  message: string;
  timestamp: string;
  amount?: string;
  currency?: string;
  severity?: 'info' | 'warning' | 'error';
}

interface HedgePosition {
  currency: string;
  totalExposure: number;
  hedgedAmount: number;
  hedgeRatio: number;
  pnl: number;
  lastUpdate: string;
}

export default function AdminPage() {
  const { address, isConnected } = useAccount();
  const [stats, setStats] = useState<PlatformStats | null>(null);
  const [hedgePositions, setHedgePositions] = useState<HedgePosition[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'positions' | 'activity'>('overview');

  // Mock admin addresses (in real app, this would be verified on-chain)
  const adminAddresses = [
    '0x742D35Cc6634C0532925a3b8D0C9964F3462d47e',
    '0x8ba1f109551bD432803012645Hac136c7234B7E23'
  ];

  const isAdmin = address && adminAddresses.includes(address);

  // Mock data
  const mockStats: PlatformStats = {
    totalVolume: 12750425.50,
    totalTransactions: 1247,
    activeDeposits: 23,
    totalHedged: 8925300.25,
    avgHedgeRatio: 72.4,
    currencies: ['INR', 'PHP', 'NGN', 'KES', 'GHS'],
    recentActivity: [
      {
        type: 'deposit',
        message: 'New deposit received: $2,500 USDC → NGN',
        timestamp: new Date(Date.now() - 300000).toISOString(),
        amount: '2500',
        currency: 'NGN'
      },
      {
        type: 'hedge',
        message: 'Hedge position updated for INR (78.5% ratio)',
        timestamp: new Date(Date.now() - 600000).toISOString(),
        severity: 'info'
      },
      {
        type: 'claim',
        message: 'Funds claimed: $750.25 → PHP',
        timestamp: new Date(Date.now() - 900000).toISOString(),
        amount: '750.25',
        currency: 'PHP'
      },
      {
        type: 'alert',
        message: 'High volatility detected for NGN pair',
        timestamp: new Date(Date.now() - 1200000).toISOString(),
        severity: 'warning'
      },
      {
        type: 'deposit',
        message: 'New deposit received: $1,000 USDC → INR',
        timestamp: new Date(Date.now() - 1800000).toISOString(),
        amount: '1000',
        currency: 'INR'
      }
    ]
  };

  const mockHedgePositions: HedgePosition[] = [
    {
      currency: 'INR',
      totalExposure: 4250000,
      hedgedAmount: 3336250,
      hedgeRatio: 78.5,
      pnl: 12450.75,
      lastUpdate: new Date(Date.now() - 300000).toISOString()
    },
    {
      currency: 'PHP',
      totalExposure: 2100000,
      hedgedAmount: 1470000,
      hedgeRatio: 70.0,
      pnl: -5230.25,
      lastUpdate: new Date(Date.now() - 450000).toISOString()
    },
    {
      currency: 'NGN',
      totalExposure: 3500000,
      hedgedAmount: 2870000,
      hedgeRatio: 82.0,
      pnl: 8920.50,
      lastUpdate: new Date(Date.now() - 600000).toISOString()
    },
    {
      currency: 'KES',
      totalExposure: 1800000,
      hedgedAmount: 1188000,
      hedgeRatio: 66.0,
      pnl: 3475.25,
      lastUpdate: new Date(Date.now() - 750000).toISOString()
    },
    {
      currency: 'GHS',
      totalExposure: 900000,
      hedgedAmount: 630000,
      hedgeRatio: 70.0,
      pnl: -1205.75,
      lastUpdate: new Date(Date.now() - 900000).toISOString()
    }
  ];

  useEffect(() => {
    if (isConnected && isAdmin) {
      fetchAdminData();
    }
  }, [isConnected, isAdmin]);

  const fetchAdminData = async () => {
    setLoading(true);
    try {
      // Mock API calls
      setTimeout(() => {
        setStats(mockStats);
        setHedgePositions(mockHedgePositions);
        setLoading(false);
      }, 1000);
    } catch (error) {
      console.error('Error fetching admin data:', error);
      setLoading(false);
    }
  };

  const getActivityIcon = (type: string) => {
    switch (type) {
      case 'deposit':
        return (
          <svg className="w-5 h-5 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
          </svg>
        );
      case 'claim':
        return (
          <svg className="w-5 h-5 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        );
      case 'hedge':
        return (
          <svg className="w-5 h-5 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        );
      case 'alert':
        return (
          <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L5.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
          </svg>
        );
      default:
        return null;
    }
  };

  const getSeverityColor = (severity?: string) => {
    switch (severity) {
      case 'warning': return 'bg-yellow-50 border-yellow-200';
      case 'error': return 'bg-red-50 border-red-200';
      default: return 'bg-blue-50 border-blue-200';
    }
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
              Admin Dashboard
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Monitor platform performance and manage hedge positions
            </p>
          </motion.div>
        </div>

        {/* Access Control */}
        {!isConnected ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center"
          >
            <div className="w-16 h-16 bg-yellow-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-yellow-900 mb-2">
              Connect Your Wallet
            </h3>
            <p className="text-yellow-700">
              Please connect your wallet to access the admin dashboard
            </p>
          </motion.div>
        ) : !isAdmin ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-red-50 border border-red-200 rounded-xl p-8 text-center"
          >
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728L5.636 5.636m12.728 12.728L18.364 5.636M5.636 18.364l12.728-12.728" />
              </svg>
            </div>
            <h3 className="text-xl font-semibold text-red-900 mb-2">
              Access Denied
            </h3>
            <p className="text-red-700">
              You don't have admin privileges to access this dashboard
            </p>
          </motion.div>
        ) : (
          <>
            {/* Tab Navigation */}
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-white rounded-xl shadow-lg p-6 mb-8"
            >
              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'overview', label: 'Overview', icon: '📊' },
                  { id: 'positions', label: 'Hedge Positions', icon: '🛡️' },
                  { id: 'activity', label: 'Recent Activity', icon: '📈' }
                ].map((tab) => (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg font-medium transition-all ${
                      activeTab === tab.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    <span>{tab.icon}</span>
                    {tab.label}
                  </button>
                ))}
              </div>
            </motion.div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
                <span className="ml-3 text-gray-600">Loading admin data...</span>
              </div>
            ) : (
              <>
                {/* Overview Tab */}
                {activeTab === 'overview' && stats && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-6"
                  >
                    {/* Key Metrics */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                      <div className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Total Volume</p>
                            <p className="text-2xl font-bold text-gray-900">
                              ${stats.totalVolume.toLocaleString()}
                            </p>
                          </div>
                          <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Transactions</p>
                            <p className="text-2xl font-bold text-gray-900">
                              {stats.totalTransactions.toLocaleString()}
                            </p>
                          </div>
                          <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Active Deposits</p>
                            <p className="text-2xl font-bold text-gray-900">
                              {stats.activeDeposits}
                            </p>
                          </div>
                          <div className="w-12 h-12 bg-yellow-100 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                          </div>
                        </div>
                      </div>

                      <div className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex items-center justify-between">
                          <div>
                            <p className="text-sm text-gray-600">Avg Hedge Ratio</p>
                            <p className="text-2xl font-bold text-gray-900">
                              {stats.avgHedgeRatio}%
                            </p>
                          </div>
                          <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center">
                            <svg className="w-6 h-6 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                            </svg>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Supported Currencies */}
                    <div className="bg-white rounded-xl shadow-lg p-6">
                      <h3 className="text-lg font-semibold text-gray-900 mb-4">Supported Currencies</h3>
                      <div className="flex flex-wrap gap-3">
                        {stats.currencies.map((currency) => (
                          <span
                            key={currency}
                            className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-medium"
                          >
                            {currency}
                          </span>
                        ))}
                      </div>
                    </div>
                  </motion.div>
                )}

                {/* Hedge Positions Tab */}
                {activeTab === 'positions' && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="space-y-4"
                  >
                    {hedgePositions.map((position, index) => (
                      <div key={position.currency} className="bg-white rounded-xl shadow-lg p-6">
                        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                          <div className="flex-1">
                            <div className="flex items-center gap-3 mb-4">
                              <div className="w-10 h-10 bg-gradient-to-r from-purple-500 to-blue-500 rounded-full flex items-center justify-center">
                                <span className="text-white font-bold text-sm">{position.currency}</span>
                              </div>
                              <div>
                                <h3 className="text-lg font-semibold text-gray-900">{position.currency} Position</h3>
                                <p className="text-sm text-gray-600">
                                  Last updated: {new Date(position.lastUpdate).toLocaleString()}
                                </p>
                              </div>
                            </div>

                            <div className="grid grid-cols-2 md:grid-cols-5 gap-4 text-sm">
                              <div>
                                <p className="text-gray-500">Total Exposure</p>
                                <p className="font-medium text-gray-900">${position.totalExposure.toLocaleString()}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Hedged Amount</p>
                                <p className="font-medium text-gray-900">${position.hedgedAmount.toLocaleString()}</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Hedge Ratio</p>
                                <p className="font-medium text-gray-900">{position.hedgeRatio}%</p>
                              </div>
                              <div>
                                <p className="text-gray-500">Unrealized PnL</p>
                                <p className={`font-medium ${position.pnl >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                                  {position.pnl >= 0 ? '+' : ''}${position.pnl.toLocaleString()}
                                </p>
                              </div>
                              <div>
                                <p className="text-gray-500">Risk Level</p>
                                <span className={`inline-block px-2 py-1 rounded-full text-xs font-medium ${
                                  position.hedgeRatio >= 80 ? 'bg-green-100 text-green-800' :
                                  position.hedgeRatio >= 60 ? 'bg-yellow-100 text-yellow-800' :
                                  'bg-red-100 text-red-800'
                                }`}>
                                  {position.hedgeRatio >= 80 ? 'Low' : position.hedgeRatio >= 60 ? 'Medium' : 'High'}
                                </span>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-col gap-2 min-w-fit">
                            <button className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium">
                              Adjust Position
                            </button>
                            <button className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors text-sm font-medium">
                              View Details
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </motion.div>
                )}

                {/* Activity Tab */}
                {activeTab === 'activity' && stats && (
                  <motion.div
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="bg-white rounded-xl shadow-lg p-6"
                  >
                    <h3 className="text-lg font-semibold text-gray-900 mb-6">Recent Activity</h3>
                    <div className="space-y-4">
                      {stats.recentActivity.map((activity, index) => (
                        <div
                          key={index}
                          className={`p-4 rounded-lg border ${getSeverityColor(activity.severity)}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="flex-shrink-0 mt-1">
                              {getActivityIcon(activity.type)}
                            </div>
                            <div className="flex-1">
                              <p className="text-gray-900 font-medium">{activity.message}</p>
                              <p className="text-sm text-gray-600 mt-1">
                                {new Date(activity.timestamp).toLocaleString()}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
}
