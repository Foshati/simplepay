// app/page.tsx
'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'react-hot-toast'
import { Wallet, Shield, Zap, Globe, ArrowRight, CheckCircle } from 'lucide-react'

export default function Home() {
  const [walletAddress, setWalletAddress] = useState('')
  const [businessName, setBusinessName] = useState('')
  const [email, setEmail] = useState('')
  const [isLoading, setIsLoading] = useState(false)
  const router = useRouter()

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!walletAddress || !businessName) {
      toast.error('Wallet address and business name are required')
      return
    }

    setIsLoading(true)
    try {
      const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/api/merchants/register`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          walletAddress,
          businessName,
          email: email || undefined
        })
      })

      const data = await response.json()
      
      if (!response.ok) {
        throw new Error(data.error || 'Registration failed')
      }

      toast.success('Registration successful!')
      localStorage.setItem('merchantData', JSON.stringify(data))
      router.push(`/dashboard/${walletAddress}`)
    } catch (error) {
      if (error instanceof Error) {
        toast.error(error.message)
      } else {
        toast.error('An unexpected error occurred')
      }
    } finally {
      setIsLoading(false)
    }
  }

  const features = [
    {
      icon: Shield,
      title: 'Non-Custodial',
      description: 'You control your funds. We never hold your private keys or cryptocurrencies.'
    },
    {
      icon: Zap,
      title: 'Instant Payments',
      description: 'Accept crypto payments directly to your wallet with automatic commission handling.'
    },
    {
      icon: Globe,
      title: 'Multi-Chain Support',
      description: 'Support for Ethereum, BSC, Polygon and other EVM-compatible networks.'
    }
  ]

  return (
    <div className="container mx-auto px-4 py-12">
      {/* Hero Section */}
      <div className="text-center mb-16">
        <h1 className="text-5xl md:text-7xl font-bold mb-6">
          <span className="gradient-text">Crypto Payment</span>
          <br />
          <span className="text-white">Gateway</span>
        </h1>
        <p className="text-xl  text-gray-300 mb-8 max-w-2xl mx-auto">
          Accept cryptocurrency payments directly to your wallet with our non-custodial payment gateway.
          No intermediaries, full control.
        </p>
      </div>

      {/* Features */}
      <div className="grid md:grid-cols-3 gap-8  mb-16">
        {features.map((feature, index) => (
          <div key={index} className="glass-effect p-6 text-center group hover:scale-105 transition-all duration-300">
            <feature.icon className="w-12 h-12 text-blue-400 mx-auto mb-4 group-hover:text-purple-400 transition-colors" />
            <h3 className="text-xl font-semibold text-white mb-2">{feature.title}</h3>
            <p className="text-gray-300">{feature.description}</p>
          </div>
        ))}
      </div>

      {/* Registration Form */}
      <div className="max-w-md mx-auto glass-effect p-8">
        <div className="text-center mb-6">
          <Wallet className="w-12 h-12 text-blue-400 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-white mb-2">Get Started</h2>
          <p className="text-gray-300">Register your wallet to start accepting payments</p>
        </div>

        <form onSubmit={handleRegister} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Wallet Address *
            </label>
            <input
              type="text"
              value={walletAddress}
              onChange={(e) => setWalletAddress(e.target.value)}
              placeholder="0x..."
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Business Name *
            </label>
            <input
              type="text"
              value={businessName}
              onChange={(e) => setBusinessName(e.target.value)}
              placeholder="Your Business Name"
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              required
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-300 mb-2">
              Email (Optional)
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="your@email.com"
              className="w-full px-4 py-3 bg-white/10 border border-white/30 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="w-full btn-primary disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center space-x-2"
          >
            {isLoading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-2 border-white border-t-transparent" />
            ) : (
              <>
                <span>Create Payment Gateway</span>
                <ArrowRight className="w-5 h-5" />
              </>
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <p className="text-sm text-gray-400">
            Already registered?{' '}
            <button
              onClick={() => {
                const address = prompt('Enter your wallet address:')
                if (address) router.push(`/dashboard/${address}`)
              }}
              className="text-blue-400 hover:text-blue-300 underline"
            >
              Go to Dashboard
            </button>
          </p>
        </div>
      </div>

      {/* Benefits */}
      <div className="mt-16 text-center">
        <h3 className="text-3xl font-bold text-white mb-8">Why Choose Our Gateway?</h3>
        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {[
            'No custody of funds',
            'Automatic commission',
            'QR code payments',
            'Webhook integration'
          ].map((benefit, index) => (
            <div key={index} className="flex items-center space-x-2 text-gray-300">
              <CheckCircle className="w-5 h-5 text-green-400 flex-shrink-0" />
              <span>{benefit}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}