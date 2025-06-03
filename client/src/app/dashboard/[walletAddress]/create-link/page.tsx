/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @next/next/no-img-element */
/* eslint-disable @typescript-eslint/no-explicit-any */
// app/dashboard/[walletAddress]/create-link/page.tsx
"use client";
import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { toast } from "react-hot-toast";
import { ArrowLeft, QrCode, Copy, ExternalLink } from "lucide-react";
import Link from "next/link";

export default function CreatePaymentLink() {
  const params = useParams();
  const router = useRouter();
  const walletAddress = params.walletAddress as string;

  const [formData, setFormData] = useState({
    title: "",
    description: "",
    amount: "",
    orderId: "",
    maxUses: "",
    successUrl: "",
    cancelUrl: "",
    webhookUrl: "",
  });

  const [createdLink, setCreatedLink] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.title || !formData.amount) {
      toast.error("Title and amount are required");
      return;
    }

    setIsLoading(true);
    try {
      const payload = {
        title: formData.title,
        description: formData.description || undefined,
        amount: parseFloat(formData.amount),
        orderId: formData.orderId || undefined,
        maxUses: formData.maxUses ? parseInt(formData.maxUses) : undefined,
        successUrl: formData.successUrl || undefined,
        cancelUrl: formData.cancelUrl || undefined,
        webhookUrl: formData.webhookUrl || undefined,
      };

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL}/api/merchants/${walletAddress}/payment-links`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Failed to create payment link");
      }

      setCreatedLink(data);
      toast.success("Payment link created successfully!");
    } catch (error: any) {
      toast.error(error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.name]: e.target.value,
    }));
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast.success("Copied to clipboard!");
  };

  if (createdLink) {
    return (
      <div className="container mx-auto px-4 py-8 max-w-2xl">
        <div className="glass-effect p-8 text-center">
          <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-6">
            <QrCode className="w-8 h-8 text-green-400" />
          </div>

          <h1 className="text-3xl font-bold text-white mb-2">
            Payment Link Created!
          </h1>
          <p className="text-gray-300 mb-8">
            Your payment link is ready to use
          </p>

          {/* QR Code */}
          <div className="bg-white rounded-xl p-4 mb-6 inline-block">
            <img
              src={createdLink.qrCode}
              alt="Payment QR Code"
              className="w-48 h-48 mx-auto"
            />
          </div>

          {/* Payment Link */}
          <div className="bg-black/30 rounded-xl p-4 mb-6">
            <div className="flex justify-between items-center mb-2">
              <span className="text-gray-300 text-sm">Payment URL</span>
              <div className="flex space-x-2">
                <button
                  onClick={() => copyToClipboard(createdLink.paymentUrl)}
                  className="text-blue-400 hover:text-blue-300 p-1"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <a
                  href={createdLink.paymentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-400 hover:text-blue-300 p-1"
                >
                  <ExternalLink className="w-4 h-4" />
                </a>
              </div>
            </div>
            <code className="text-gray-300 text-sm break-all block">
              {createdLink.paymentUrl}
            </code>
          </div>

          {/* Link Details */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8 text-left">
            <div className="bg-white/5 rounded-lg p-4">
              <h3 className="text-white font-semibold mb-1">Title</h3>
              <p className="text-gray-300 text-sm">{createdLink.title}</p>
            </div>
            <div className="bg-white/5 rounded-lg p-4">
              <h3 className="text-white font-semibold mb-1">Amount</h3>
              <p className="text-gray-300 text-sm">{createdLink.amount} ETH</p>
            </div>
            {createdLink.description && (
              <div className="bg-white/5 rounded-lg p-4 md:col-span-2">
                <h3 className="text-white font-semibold mb-1">Description</h3>
                <p className="text-gray-300 text-sm">
                  {createdLink.description}
                </p>
              </div>
            )}
          </div>

          {/* Actions */}
          <div className="flex flex-col sm:flex-row space-y-3 sm:space-y-0 sm:space-x-4 justify-center">
            <button
              onClick={() => setCreatedLink(null)}
              className="btn-secondary"
            >
              Create Another Link
            </button>
            <Link
              href={`/dashboard/${walletAddress}`}
              className="btn-primary text-center"
            >
              Back to Dashboard
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 max-w-2xl">
      {/* Header */}
      <div className="flex items-center space-x-4 mb-8">
        <Link
          href={`/dashboard/${walletAddress}`}
          className="p-2 hover:bg-white/10 rounded-lg transition-colors"
        >
          <ArrowLeft className="w-6 h-6 text-white" />
        </Link>
        <div>
          <h1 className="text-3xl font-bold text-white">Create Payment Link</h1>
          <p className="text-gray-300">
            Generate a payment link for your products or services
          </p>
        </div>
      </div>

      {/* Form */}
      <form onSubmit={handleSubmit} className="glass-effect p-8 space-y-6">
        {/* Required Fields */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Title *
            </label>
            <input
              type="text"
              name="title"
              value={formData.title}
              onChange={handleInputChange}
              placeholder="e.g., Premium Course Access"
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Amount (ETH) *
            </label>
            <input
              type="number"
              name="amount"
              value={formData.amount}
              onChange={handleInputChange}
              placeholder="0.1"
              step="0.001"
              min="0"
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-300 mb-2">
            Description
          </label>
          <textarea
            name="description"
            value={formData.description}
            onChange={handleInputChange}
            placeholder="Describe what the customer is paying for..."
            rows={3}
            className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none"
          />
        </div>

        {/* Optional Fields */}
        <div className="border-t border-white/20 pt-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Optional Settings
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Order ID
              </label>
              <input
                type="text"
                name="orderId"
                value={formData.orderId}
                onChange={handleInputChange}
                placeholder="ORDER-001"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Max Uses
              </label>
              <input
                type="number"
                name="maxUses"
                value={formData.maxUses}
                onChange={handleInputChange}
                placeholder="10"
                min="1"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* URLs */}
        <div className="border-t border-white/20 pt-6">
          <h3 className="text-lg font-semibold text-white mb-4">
            Redirect URLs
          </h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Success URL
              </label>
              <input
                type="url"
                name="successUrl"
                value={formData.successUrl}
                onChange={handleInputChange}
                placeholder="https://yoursite.com/success"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Cancel URL
              </label>
              <input
                type="url"
                name="cancelUrl"
                value={formData.cancelUrl}
                onChange={handleInputChange}
                placeholder="https://yoursite.com/cancel"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-300 mb-2">
                Webhook URL
              </label>
              <input
                type="url"
                name="webhookUrl"
                value={formData.webhookUrl}
                onChange={handleInputChange}
                placeholder="https://yoursite.com/webhook"
                className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Submit Button */}
        <div className="pt-6">
          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
            ) : (
              <>
                <QrCode className="w-5 h-5" />
                <span>Create Payment Link</span>
              </>
            )}
          </button>
        </div>
      </form>
    </div>
  );
}
