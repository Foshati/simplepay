/* eslint-disable react-hooks/exhaustive-deps */
// app/dashboard/[walletAddress]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams } from "next/navigation";
import { toast } from "react-hot-toast";
import {
  Wallet,
  Plus,
  Copy,
  ExternalLink,
  Activity,
  DollarSign,
  ShoppingCart,
  TrendingUp,
  Settings,
  QrCode,
} from "lucide-react";
import Link from "next/link";

interface Merchant {
  id: string;
  walletAddress: string;
  businessName: string;
  apiKey: string;
  totalSales: number;
  totalOrders: number;
  isActive: boolean;
  createdAt: string;
  paymentLinks: PaymentLink[];
  transactions: Transaction[];
}

interface PaymentLink {
  id: string;
  linkId: string;
  title: string;
  amount: number;
  currentUses: number;
  maxUses?: number;
  isActive: boolean;
  createdAt: string;
}

interface Transaction {
  id: string;
  txHash: string;
  amount: number;
  merchantAmount: number;
  commission: number;
  status: string;
  createdAt: string;
  buyerAddress: string;
}

export default function Dashboard() {
  const params = useParams();
  const walletAddress = params.walletAddress as string;
  const [merchant, setMerchant] = useState<Merchant | null>(null);
  const [balance, setBalance] = useState<string>("0");
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("overview");

  useEffect(() => {
    fetchMerchantData();
    fetchBalance();
  }, [walletAddress]);

  const fetchMerchantData = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/merchants/${walletAddress}`
      );
      const data = await response.json();

      if (response.ok) {
        setMerchant(data);
      } else {
        toast.error(data.error || "Failed to fetch merchant data");
      }
    } catch {
      toast.error("Failed to connect to server");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchBalance = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/merchants/${walletAddress}/balance`
      );
      const data = await response.json();

      if (response.ok) {
        setBalance(data.balance);
      }
    } catch (error) {
      console.error("Failed to fetch balance:", error);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  const formatAddress = (addr: string) =>
    `${addr.slice(0, 6)}...${addr.slice(-4)}`;

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-2 border-blue-500 border-t-transparent"></div>
      </div>
    );
  }

  if (!merchant) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <h1 className="text-2xl font-bold text-white mb-4">
            Merchant Not Found
          </h1>
          <Link href="/" className="btn-primary">
            Register New Merchant
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      {/* Header */}
      <header className="glass-effect mx-4 mt-4 p-6 flex flex-col md:flex-row justify-between items-start md:items-center space-y-4 md:space-y-0">
        <div>
          <h1 className="text-2xl font-bold text-white mb-1">
            {merchant.businessName}
          </h1>
          <div className="flex items-center space-x-2 text-gray-300">
            <Wallet className="w-4 h-4" />
            <span className="text-sm">
              {formatAddress(merchant.walletAddress)}
            </span>
            <button
              onClick={() => copyToClipboard(merchant.walletAddress)}
              className="hover:text-white transition-colors"
            >
              <Copy className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="flex space-x-3">
          <Link
            href={`/dashboard/${walletAddress}/create-link`}
            className="btn-primary flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Create Payment Link</span>
          </Link>
          <button className="btn-secondary">
            <Settings className="w-5 h-5" />
          </button>
        </div>
      </header>

      {/* Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 p-6">
        <div className="glass-effect p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm">Wallet Balance</p>
              <p className="text-2xl font-bold text-white">
                {parseFloat(balance).toFixed(4)} ETH
              </p>
            </div>
            <Wallet className="w-8 h-8 text-blue-400" />
          </div>
        </div>

        <div className="glass-effect p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm">Total Sales</p>
              <p className="text-2xl font-bold text-white">
                {merchant.totalSales.toFixed(4)} ETH
              </p>
            </div>
            <DollarSign className="w-8 h-8 text-green-400" />
          </div>
        </div>

        <div className="glass-effect p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm">Total Orders</p>
              <p className="text-2xl font-bold text-white">
                {merchant.totalOrders}
              </p>
            </div>
            <ShoppingCart className="w-8 h-8 text-purple-400" />
          </div>
        </div>

        <div className="glass-effect p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-300 text-sm">Active Links</p>
              <p className="text-2xl font-bold text-white">
                {merchant.paymentLinks.filter((link) => link.isActive).length}
              </p>
            </div>
            <TrendingUp className="w-8 h-8 text-orange-400" />
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="px-6">
        <div className="flex space-x-1 glass-effect p-1 rounded-xl w-fit">
          {["overview", "payment-links", "transactions"].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                activeTab === tab
                  ? "bg-blue-500 text-white shadow-lg"
                  : "text-gray-300 hover:text-white hover:bg-white/10"
              }`}
            >
              {tab.charAt(0).toUpperCase() + tab.slice(1).replace("-", " ")}
            </button>
          ))}
        </div>
      </div>

      {/* Tab Content */}
      <div className="p-6">
        {activeTab === "payment-links" && (
          <div className="glass-effect p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Payment Links</h2>
              <Link
                href={`/dashboard/${walletAddress}/create-link`}
                className="btn-primary flex items-center space-x-2"
              >
                <Plus className="w-4 h-4" />
                <span>New Link</span>
              </Link>
            </div>

            <div className="space-y-4">
              {merchant.paymentLinks.length === 0 ? (
                <div className="text-center py-8">
                  <QrCode className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-300">No payment links created yet</p>
                </div>
              ) : (
                merchant.paymentLinks.map((link) => (
                  <div
                    key={link.id}
                    className="bg-white/5 rounded-xl p-4 flex justify-between items-center"
                  >
                    <div>
                      <h3 className="font-semibold text-white">{link.title}</h3>
                      <p className="text-gray-300 text-sm">{link.amount} ETH</p>
                      <p className="text-gray-400 text-xs">
                        {link.currentUses} uses{" "}
                        {link.maxUses && `/ ${link.maxUses} max`}
                      </p>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs ${
                          link.isActive
                            ? "bg-green-500/20 text-green-400"
                            : "bg-red-500/20 text-red-400"
                        }`}
                      >
                        {link.isActive ? "Active" : "Inactive"}
                      </span>
                      <Link
                        href={`/pay/${link.linkId}`}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <ExternalLink className="w-4 h-4 text-gray-400" />
                      </Link>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "transactions" && (
          <div className="glass-effect p-6">
            <h2 className="text-xl font-bold text-white mb-6">
              Recent Transactions
            </h2>

            <div className="space-y-4">
              {merchant.transactions.length === 0 ? (
                <div className="text-center py-8">
                  <Activity className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-300">No transactions yet</p>
                </div>
              ) : (
                merchant.transactions.map((tx) => (
                  <div key={tx.id} className="bg-white/5 rounded-xl p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <div className="flex items-center space-x-2 mb-2">
                          <span
                            className={`px-2 py-1 rounded-full text-xs ${
                              tx.status === "completed"
                                ? "bg-green-500/20 text-green-400"
                                : tx.status === "pending"
                                ? "bg-yellow-500/20 text-yellow-400"
                                : "bg-red-500/20 text-red-400"
                            }`}
                          >
                            {tx.status}
                          </span>
                          <span className="text-gray-400 text-xs">
                            {new Date(tx.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-white font-semibold">
                          {tx.amount} ETH
                        </p>
                        <p className="text-gray-300 text-sm">
                          Merchant received: {tx.merchantAmount} ETH
                        </p>
                        <p className="text-gray-400 text-xs">
                          From: {formatAddress(tx.buyerAddress)}
                        </p>
                      </div>
                      <button
                        onClick={() => copyToClipboard(tx.txHash)}
                        className="p-2 hover:bg-white/10 rounded-lg transition-colors"
                      >
                        <Copy className="w-4 h-4 text-gray-400" />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}

        {activeTab === "overview" && (
          <div className="space-y-6">
            {/* API Key Section */}
            <div className="glass-effect p-6">
              <h2 className="text-xl font-bold text-white mb-4">
                API Integration
              </h2>
              <div className="bg-black/30 rounded-lg p-4">
                <div className="flex justify-between items-center mb-2">
                  <label className="text-gray-300 text-sm">API Key</label>
                  <button
                    onClick={() => copyToClipboard(merchant.apiKey)}
                    className="text-blue-400 hover:text-blue-300 text-sm flex items-center space-x-1"
                  >
                    <Copy className="w-4 h-4" />
                    <span>Copy</span>
                  </button>
                </div>
                <code className="text-gray-300 text-sm break-all">
                  {merchant.apiKey}
                </code>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="glass-effect p-6">
              <h2 className="text-xl font-bold text-white mb-4">
                Quick Actions
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <Link
                  href={`/dashboard/${walletAddress}/create-link`}
                  className="btn-secondary text-center"
                >
                  Create Payment Link
                </Link>
                <button onClick={fetchBalance} className="btn-secondary">
                  Refresh Balance
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
