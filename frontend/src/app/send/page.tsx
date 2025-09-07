'use client';

import { useState, useEffect } from 'react';
import { useAccount } from 'wagmi';
import { motion } from 'framer-motion';
import Link from 'next/link';

interface Currency {
  code: string;
  name: string;
  flag: string;
  rate: number;
}

interface HedgePrediction {
  hedgeRatio: number;
  confidence: number;
  riskProfile: number;
  estimatedFees: number;
  estimatedArrival: string;
}

export default function SendPage() {
  const { address, isConnected } = useAccount();
  const [amount, setAmount] = useState('');
  const [destCurrency, setDestCurrency] = useState('INR');
  const [recipient, setRecipient] = useState('');
  const [riskProfile, setRiskProfile] = useState(1);
  const [loading, setLoading] = useState(false);
  const [prediction, setPrediction] = useState<HedgePrediction | null>(null);
  const [step, setStep] = useState<'form' | 'review' | 'confirm'>('form');

  const currencies: Currency[] = [
    { code: 'INR', name: 'Indian Rupee', flag: '🇮🇳', rate: 83.25 },
    { code: 'PHP', name: 'Philippine Peso', flag: '🇵🇭', rate: 56.12 },
    { code: 'NGN', name: 'Nigerian Naira', flag: '🇳🇬', rate: 1580.50 },
    { code: 'KES', name: 'Kenyan Shilling', flag: '🇰🇪', rate: 132.75 },
    { code: 'GHS', name: 'Ghanaian Cedi', flag: '🇬🇭', rate: 12.45 }
  ];

  const riskProfiles = [
    { id: 0, name: 'Conservative', description: 'Minimal volatility exposure', hedgeTarget: '85-95%' },
    { id: 1, name: 'Moderate', description: 'Balanced risk-return profile', hedgeTarget: '65-85%' },
    { id: 2, name: 'Aggressive', description: 'Higher potential returns', hedgeTarget: '45-65%' }
  ];

  useEffect(() => {
    if (amount && parseFloat(amount) > 0 && destCurrency) {
      fetchHedgePrediction();
    }
  }, [amount, destCurrency, riskProfile]);

  const fetchHedgePrediction = async () => {
    try {
      const response = await fetch('http://localhost:8000/predict', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          base_currency: 'USD',
          target_currency: destCurrency,
          amount: parseFloat(amount),
          risk_profile: riskProfile,
          time_horizon: 7
        }),
      });

      if (response.ok) {
        const data = await response.json();
        const selectedCurrency = currencies.find(c => c.code === destCurrency);
        
        setPrediction({
          hedgeRatio: data.hedge_ratio * 100,
          confidence: data.confidence * 100,
          riskProfile,
          estimatedFees: parseFloat(amount) * 0.005, // 0.5% fee
          estimatedArrival: new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString()
        });
      }
    } catch (error) {
      console.error('Error fetching prediction:', error);
      // Fallback prediction
      setPrediction({
        hedgeRatio: 72.5,
        confidence: 85.2,
        riskProfile,
        estimatedFees: parseFloat(amount) * 0.005,
        estimatedArrival: new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleDateString()
      });
    }
  };

  const handleSend = async () => {
    setLoading(true);
    try {
      // Mock transaction - in real app, this would interact with smart contract
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Mock success - redirect to claim page with generated reference
      const mockRef = '0x' + Math.random().toString(16).substring(2, 66);
      window.location.href = `/claim?ref=${mockRef}&success=true`;
    } catch (error) {
      console.error('Error sending remittance:', error);
      setLoading(false);
    }
  };

  const selectedCurrency = currencies.find(c => c.code === destCurrency);
  const convertedAmount = selectedCurrency && amount ? parseFloat(amount) * selectedCurrency.rate : 0;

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
              Send Remittance
            </h1>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Send money globally with AI-powered FX hedging
            </p>
          </motion.div>
        </div>

        {/* Progress Steps */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <div className="flex items-center justify-center space-x-8">
            {[
              { id: 'form', name: 'Details', number: 1 },
              { id: 'review', name: 'Review', number: 2 },
              { id: 'confirm', name: 'Confirm', number: 3 }
            ].map((stepItem, index) => (
              <div key={stepItem.id} className="flex items-center">
                <div className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  step === stepItem.id
                    ? 'bg-blue-600 border-blue-600 text-white'
                    : index < ['form', 'review', 'confirm'].indexOf(step)
                    ? 'bg-green-600 border-green-600 text-white'
                    : 'border-gray-300 text-gray-500'
                }`}>
                  {index < ['form', 'review', 'confirm'].indexOf(step) ? (
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                    </svg>
                  ) : (
                    stepItem.number
                  )}
                </div>
                <span className={`ml-2 text-sm font-medium ${
                  step === stepItem.id ? 'text-blue-600' : 'text-gray-500'
                }`}>
                  {stepItem.name}
                </span>
                {index < 2 && (
                  <div className={`w-8 h-0.5 ml-4 ${
                    index < ['form', 'review', 'confirm'].indexOf(step) ? 'bg-green-600' : 'bg-gray-300'
                  }`} />
                )}
              </div>
            ))}
          </div>
        </motion.div>

        {!isConnected ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            className="bg-yellow-50 border border-yellow-200 rounded-xl p-8 text-center"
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
              Please connect your wallet to send a remittance
            </p>
          </motion.div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Form */}
            <div className="lg:col-span-2">
              {step === 'form' && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-xl shadow-lg p-6"
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Transfer Details</h2>
                  
                  <div className="space-y-6">
                    {/* Amount Input */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Amount (USDC)
                      </label>
                      <div className="relative">
                        <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                          <span className="text-gray-500 sm:text-sm">$</span>
                        </div>
                        <input
                          type="number"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          className="block w-full pl-7 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                          placeholder="0.00"
                          min="1"
                          step="0.01"
                        />
                        <div className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none">
                          <span className="text-gray-500 sm:text-sm">USDC</span>
                        </div>
                      </div>
                    </div>

                    {/* Currency Selection */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Destination Currency
                      </label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {currencies.map((currency) => (
                          <button
                            key={currency.code}
                            onClick={() => setDestCurrency(currency.code)}
                            className={`p-4 border rounded-lg text-left transition-all ${
                              destCurrency === currency.code
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-300 hover:border-gray-400'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span className="text-2xl">{currency.flag}</span>
                              <div>
                                <p className="font-medium text-gray-900">{currency.code}</p>
                                <p className="text-sm text-gray-600">{currency.name}</p>
                                <p className="text-xs text-gray-500">1 USD = {currency.rate} {currency.code}</p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    {/* Recipient Address */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Recipient Wallet Address
                      </label>
                      <input
                        type="text"
                        value={recipient}
                        onChange={(e) => setRecipient(e.target.value)}
                        className="block w-full px-3 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        placeholder="0x..."
                      />
                    </div>

                    {/* Risk Profile */}
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-3">
                        Risk Profile
                      </label>
                      <div className="space-y-3">
                        {riskProfiles.map((profile) => (
                          <button
                            key={profile.id}
                            onClick={() => setRiskProfile(profile.id)}
                            className={`w-full p-4 border rounded-lg text-left transition-all ${
                              riskProfile === profile.id
                                ? 'border-blue-500 bg-blue-50'
                                : 'border-gray-300 hover:border-gray-400'
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <div>
                                <p className="font-medium text-gray-900">{profile.name}</p>
                                <p className="text-sm text-gray-600">{profile.description}</p>
                              </div>
                              <div className="text-right">
                                <p className="text-sm font-medium text-gray-900">Target: {profile.hedgeTarget}</p>
                              </div>
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>

                    <button
                      onClick={() => setStep('review')}
                      disabled={!amount || !recipient || parseFloat(amount) <= 0}
                      className="w-full bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
                    >
                      Review Transfer
                    </button>
                  </div>
                </motion.div>
              )}

              {step === 'review' && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-xl shadow-lg p-6"
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Review Transfer</h2>
                  
                  <div className="space-y-6">
                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <p className="text-gray-500">Sending</p>
                          <p className="font-medium text-gray-900">${amount} USDC</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Receiving</p>
                          <p className="font-medium text-gray-900">
                            ~{convertedAmount.toLocaleString()} {destCurrency}
                          </p>
                        </div>
                        <div>
                          <p className="text-gray-500">Recipient</p>
                          <p className="font-medium text-gray-900 truncate">{recipient}</p>
                        </div>
                        <div>
                          <p className="text-gray-500">Risk Profile</p>
                          <p className="font-medium text-gray-900">
                            {riskProfiles.find(p => p.id === riskProfile)?.name}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={() => setStep('form')}
                        className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 transition-colors"
                      >
                        Back
                      </button>
                      <button
                        onClick={() => setStep('confirm')}
                        className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors"
                      >
                        Confirm
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}

              {step === 'confirm' && (
                <motion.div
                  initial={{ opacity: 0, x: -20 }}
                  animate={{ opacity: 1, x: 0 }}
                  className="bg-white rounded-xl shadow-lg p-6"
                >
                  <h2 className="text-2xl font-bold text-gray-900 mb-6">Confirm Transaction</h2>
                  
                  <div className="space-y-6">
                    <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                      <div className="flex items-start gap-3">
                        <svg className="w-5 h-5 text-yellow-600 mt-0.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L5.732 15.5c-.77.833.192 2.5 1.732 2.5z" />
                        </svg>
                        <div>
                          <p className="font-medium text-yellow-900">Please review carefully</p>
                          <p className="text-sm text-yellow-700 mt-1">
                            This transaction cannot be reversed once confirmed.
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="bg-gray-50 rounded-lg p-4">
                      <div className="space-y-3 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-500">Amount:</span>
                          <span className="font-medium">${amount} USDC</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Platform Fee:</span>
                          <span className="font-medium">${prediction?.estimatedFees.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-500">Hedge Ratio:</span>
                          <span className="font-medium">{prediction?.hedgeRatio.toFixed(1)}%</span>
                        </div>
                        <div className="border-t pt-3">
                          <div className="flex justify-between font-semibold">
                            <span>Total:</span>
                            <span>${(parseFloat(amount) + (prediction?.estimatedFees || 0)).toFixed(2)} USDC</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex gap-4">
                      <button
                        onClick={() => setStep('review')}
                        disabled={loading}
                        className="flex-1 bg-gray-100 text-gray-700 py-3 px-6 rounded-lg font-semibold hover:bg-gray-200 disabled:opacity-50 transition-colors"
                      >
                        Back
                      </button>
                      <button
                        onClick={handleSend}
                        disabled={loading}
                        className="flex-1 bg-green-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-green-700 disabled:opacity-50 transition-colors flex items-center justify-center"
                      >
                        {loading ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Processing...
                          </>
                        ) : (
                          'Send Now'
                        )}
                      </button>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            {/* Sidebar - Prediction Info */}
            <div className="lg:col-span-1">
              <motion.div
                initial={{ opacity: 0, x: 20 }}
                animate={{ opacity: 1, x: 0 }}
                className="bg-white rounded-xl shadow-lg p-6 sticky top-8"
              >
                <h3 className="text-lg font-semibold text-gray-900 mb-4">
                  AI Hedge Analysis
                </h3>

                {amount && parseFloat(amount) > 0 && prediction ? (
                  <div className="space-y-4">
                    <div className="bg-blue-50 rounded-lg p-4">
                      <div className="text-center">
                        <p className="text-2xl font-bold text-blue-600">
                          {prediction.hedgeRatio.toFixed(1)}%
                        </p>
                        <p className="text-sm text-blue-700">Recommended Hedge</p>
                      </div>
                    </div>

                    <div className="space-y-3 text-sm">
                      <div className="flex justify-between">
                        <span className="text-gray-500">Confidence:</span>
                        <span className="font-medium">{prediction.confidence.toFixed(1)}%</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Est. Fees:</span>
                        <span className="font-medium">${prediction.estimatedFees.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-500">Est. Arrival:</span>
                        <span className="font-medium">{prediction.estimatedArrival}</span>
                      </div>
                    </div>

                    <div className="bg-green-50 rounded-lg p-3">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                        <p className="text-sm text-green-800 font-medium">
                          Optimal hedge ratio for your risk profile
                        </p>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="text-center text-gray-500">
                    <svg className="w-12 h-12 mx-auto mb-3 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                    </svg>
                    <p className="text-sm">
                      Enter amount to see AI hedge analysis
                    </p>
                  </div>
                )}
              </motion.div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
