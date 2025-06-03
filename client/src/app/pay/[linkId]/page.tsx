/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
// app/pay/[linkId]/page.tsx
"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import {
  Wallet,
  CreditCard,
  Shield,
  ArrowRight,
  CheckCircle,
  AlertCircle,
  Copy,
  ExternalLink,
} from "lucide-react";
import { ethers } from "ethers";

interface PaymentLink {
  id: string;
  linkId: string;
  title: string;
  description?: string;
  amount: number;
  currency: string;
  orderId?: string;
  merchant: {
    businessName: string;
    walletAddress: string;
    logo?: string;
  };
}

export default function PaymentPage() {
  const params = useParams();
  const router = useRouter();
  const linkId = params.linkId as string;

  const [paymentLink, setPaymentLink] = useState<PaymentLink | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isProcessing, setIsProcessing] = useState(false);
  const [userWallet, setUserWallet] = useState("");
  const [isConnected, setIsConnected] = useState(false);
  const [txHash, setTxHash] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<
    "pending" | "processing" | "completed" | "failed"
  >("pending");

  useEffect(() => {
    fetchPaymentLink();
    checkWalletConnection();
  }, [linkId]);

  const fetchPaymentLink = async () => {
    try {
      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/payment-links/${linkId}`
      );
      const data = await response.json();

      if (response.ok) {
        setPaymentLink(data);
      } else {
        toast.error(data.error || "Payment link not found");
        router.push("/");
      }
    } catch  {
      toast.error("Failed to load payment link");
      router.push("/");
    } finally {
      setIsLoading(false);
    }
  };

  const checkWalletConnection = async () => {
    if (typeof window !== "undefined" && window.ethereum) {
      try {
        const accounts = await window.ethereum.request({
          method: "eth_accounts",
        });
        if (accounts.length > 0) {
          setUserWallet(accounts[0]);
          setIsConnected(true);
        }
      } catch (error) {
        console.error("Error checking wallet connection:", error);
      }
    }
  };

  const connectWallet = async () => {
    if (!window.ethereum) {
      toast.error("Please install MetaMask or another Web3 wallet");
      return;
    }

    try {
      const accounts = await window.ethereum.request({
        method: "eth_requestAccounts",
      });

      if (accounts.length > 0) {
        setUserWallet(accounts[0]);
        setIsConnected(true);
        toast.success("Wallet connected successfully!");
      }
    } catch {
      toast.error("Failed to connect wallet");
    }
  };

  const processPayment = async () => {
    if (!paymentLink || !isConnected || !userWallet) {
      toast.error("Please connect your wallet first");
      return;
    }

    setIsProcessing(true);
    setPaymentStatus("processing");

    try {
      const provider = new ethers.BrowserProvider(window.ethereum);
      const signer = await provider.getSigner();

      // Calculate commission (2% as example)
      const commissionRate = 0.02;
      const totalAmount = paymentLink.amount;
      const commission = totalAmount * commissionRate;
      const merchantAmount = totalAmount - commission;

      // Send transaction
      const tx = await signer.sendTransaction({
        to: paymentLink.merchant.walletAddress,
        value: ethers.parseEther(merchantAmount.toString()),
        data: "0x", // Empty data for simple transfer
      });

      setTxHash(tx.hash);
      toast.success("Transaction sent! Waiting for confirmation...");

      // Wait for transaction confirmation
      const receipt = await tx.wait();

      if (receipt?.status === 1) {
        // Send transaction details to backend
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_API_URL}/api/payments/process`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              txHash: tx.hash,
              paymentId: Date.now(), // In real implementation, this would come from smart contract
              amount: totalAmount,
              commission: commission,
              buyerAddress: userWallet,
              orderId: paymentLink.orderId,
              description: paymentLink.description,
              linkId: linkId,
              merchantWalletAddress: paymentLink.merchant.walletAddress,
            }),
          }
        );

        const data = await response.json();

        if (response.ok) {
          setPaymentStatus("completed");
          toast.success("Payment completed successfully!");
        } else {
          throw new Error(data.error || "Failed to record payment");
        }
      } else {
        throw new Error("Transaction failed");
      }
    } catch (error: any) {
      console.error("Payment error:", error);
      setPaymentStatus("failed");

      if (error.code === 4001) {
        toast.error("Transaction rejected by user");
      } else if (error.code === -32603) {
        toast.error("Insufficient funds");
      } else {
        toast.error(error.message || "Payment failed");
      }
    } finally {
      setIsProcessing(false);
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

  if (!paymentLink) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-16 h-16 text-red-400 mx-auto mb-4" />
          <h1 className="text-2xl font-bold text-white mb-2">
            Payment Link Not Found
          </h1>
          <p className="text-gray-300">
            This payment link may have expired or been deactivated.
          </p>
        </div>
      </div>
    );
  }

  if (paymentStatus === "completed") {
    return (
      <div className="container mx-auto px-4 py-8 max-w-md">
        <div className="glass-effect p-8 text-center">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <CheckCircle className="w-8 h-8 text-green-400" />
          </div>

          <h1 className="text-2xl font-bold text-white mb-2">
            Payment Successful!
          </h1>
          <p className="text-gray-300 mb-6">
            Your payment has been processed successfully.
          </p>

          <div className="bg-black/30 rounded-xl p-4 mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-300 text-sm">Transaction Hash</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => copyToClipboard(txHash)}
                  className="text-blue-400 hover:text-blue-300 p-1"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <a
                  href={`https://etherscan.io/tx/${txHash}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 p-1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
            <code className="text-gray-300 text-sm break-all block">
              {formatAddress(txHash)}
            </code>
          </div>

          <div className="text-left space-y-2 mb-6">
            <div className="flex justify-between">
              <span className="text-gray-300">Amount:</span>
              <span className="text-white">{paymentLink.amount} ETH</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-300">Merchant:</span>
              <span className="text-white">
                {paymentLink.merchant.businessName}
              </span>
            </div>
            {paymentLink.orderId && (
              <div className="flex justify-between">
                <span className="text-gray-300">Order ID:</span>
                <span className="text-white">{paymentLink.orderId}</span>
              </div>
            )}
          </div>

          <button
            onClick={() => router.push("/")}
            className="btn-primary w-full"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-md">
      <div className="glass-effect p-8">
        {/* Merchant Info */}
        <div className="text-center mb-8">
          {paymentLink.merchant.logo && (
            <img
              src={paymentLink.merchant.logo}
              alt={paymentLink.merchant.businessName}
              className="w-16 h-16 rounded-full mx-auto mb-4"
            />
          )}
          <h1 className="text-2xl font-bold text-white mb-2">
            {paymentLink.title}
          </h1>
          <p className="text-gray-300 mb-2">
            {paymentLink.merchant.businessName}
          </p>
          {paymentLink.description && (
            <p className="text-gray-400 text-sm">{paymentLink.description}</p>
          )}
        </div>

        {/* Payment Amount */}
        <div className="bg-gradient-to-r from-blue-500/20 to-purple-500/20 rounded-xl p-6 mb-8 text-center border border-blue-500/30">
          <div className="text-3xl font-bold text-white mb-2">
            {paymentLink.amount} ETH
          </div>
          <div className="text-gray-300 text-sm">
            ≈ ${(paymentLink.amount * 2000).toFixed(2)} USD
          </div>
        </div>

        {/* Payment Details */}
        <div className="space-y-3 mb-8">
          <div className="flex justify-between text-sm">
            <span className="text-gray-300">To:</span>
            <span className="text-white font-mono">
              {formatAddress(paymentLink.merchant.walletAddress)}
            </span>
          </div>
          {paymentLink.orderId && (
            <div className="flex justify-between text-sm">
              <span className="text-gray-300">Order ID:</span>
              <span className="text-white">{paymentLink.orderId}</span>
            </div>
          )}
          <div className="flex justify-between text-sm">
            <span className="text-gray-300">Network Fee:</span>
            <span className="text-white">~$2-5</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-gray-300">Service Fee (2%):</span>
            <span className="text-white">
              {(paymentLink.amount * 0.02).toFixed(6)} ETH
            </span>
          </div>
        </div>

        {/* Security Info */}
        <div className="bg-green-500/10 border border-green-500/30 rounded-xl p-4 mb-8">
          <div className="flex items-center space-x-2 mb-2">
            <Shield className="w-5 h-5 text-green-400" />
            <span className="text-green-400 font-semibold text-sm">
              Secure Payment
            </span>
          </div>
          <p className="text-green-300 text-xs">
            Non-custodial payment. Your funds go directly to the merchant&lsquo;s
            wallet.
          </p>
        </div>

        {/* Wallet Connection */}
        {!isConnected ? (
          <button
            onClick={connectWallet}
            className="w-full btn-primary flex items-center justify-center space-x-2"
          >
            <Wallet className="w-5 h-5" />
            <span>Connect Wallet</span>
          </button>
        ) : (
          <div className="space-y-4">
            <div className="bg-white/5 rounded-xl p-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  <Wallet className="w-5 h-5 text-green-400" />
                  <span className="text-green-400 text-sm">
                    Wallet Connected
                  </span>
                </div>
                <span className="text-white text-sm font-mono">
                  {formatAddress(userWallet)}
                </span>
              </div>
            </div>

            <button
              onClick={processPayment}
              disabled={isProcessing || paymentStatus === "processing"}
              className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
            >
              {isProcessing ? (
                <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
              ) : (
                <>
                  <CreditCard className="w-5 h-5" />
                  <span>Pay {paymentLink.amount} ETH</span>
                  <ArrowRight className="w-5 h-5" />
                </>
              )}
            </button>
          </div>
        )}

        {/* Transaction Status */}
        {txHash && paymentStatus === "processing" && (
          <div className="mt-4 bg-yellow-500/10 border border-yellow-500/30 rounded-xl p-4">
            <div className="flex items-center space-x-2 mb-2">
              <div className="animate-spin rounded-full h-4 w-4 border-2 border-yellow-400 border-t-transparent" />
              <span className="text-yellow-400 font-semibold text-sm">
                Processing Payment
              </span>
            </div>
            <p className="text-yellow-300 text-xs">
              Transaction submitted. Waiting for blockchain confirmation...
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
