/* eslint-disable @typescript-eslint/no-unused-vars */
/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable @next/next/no-img-element */
'use client';

import { useState, useEffect } from 'react';
import { toast, Toaster } from 'react-hot-toast';
import { connectWallet, getAccount, createPayment, formatAddress, formatEth } from '@/utils/web3';
import { getProducts, createUser, getUser, createPurchase, Product, User } from '@/utils/api';

export default function Home() {
  const [account, setAccount] = useState<string>('');
  const [user, setUser] = useState<User | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(false);
  const [buyingProduct, setBuyingProduct] = useState<string>('');

  useEffect(() => {
    checkWalletConnection();
    loadProducts();
  }, []);

  useEffect(() => {
    if (account) {
      loadUser();
    }
  }, [account]);

  const checkWalletConnection = async () => {
    try {
      const connectedAccount = await getAccount();
      if (connectedAccount) {
        setAccount(connectedAccount);
      }
    } catch (error) {
      console.error('Error checking wallet connection:', error);
    }
  };

  const handleConnectWallet = async () => {
    try {
      setLoading(true);
      const connectedAccount = await connectWallet();
      setAccount(connectedAccount);
      toast.success('Wallet connected successfully!');
    } catch (error) {
      console.error('Error connecting wallet:', error);
      toast.error('Failed to connect wallet');
    } finally {
      setLoading(false);
    }
  };

  const loadUser = async () => {
    try {
      const userData = await getUser(account);
      setUser(userData);
    } catch {
      // User doesn't exist, create new user
      try {
        const newUser = await createUser({ walletAddress: account });
        setUser(newUser);
        toast.success('Welcome! Your account has been created.');
      } catch (createError) {
        console.error('Error creating user:', createError);
        toast.error('Failed to create user account');
      }
    }
  };

  const loadProducts = async () => {
    try {
      const productsData = await getProducts();
      setProducts(productsData);
    } catch (error) {
      console.error('Error loading products:', error);
      toast.error('Failed to load products');
    }
  };

  const handleBuyProduct = async (product: Product) => {
    if (!account) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (product.seller.walletAddress === account) {
      toast.error('You cannot buy your own product');
      return;
    }

    try {
      setBuyingProduct(product.id);
      toast.loading('Processing payment...', { duration: 2000 });

      // Create payment on blockchain
      const tx = await createPayment(
        product.seller.walletAddress,
        product.id,
        product.price.toString()
      );

      // Extract payment ID from transaction logs
      const paymentCreatedEvent = tx.logs.find((log: any) => 
        log.topics && log.topics[0] === '0x...' // PaymentCreated event topic
      );
      
      const paymentId = Math.floor(Math.random() * 1000000); // In real app, parse from event
      const commission = product.price * 0.02; // 2% commission

      // Save purchase to database
      await createPurchase({
        txHash: tx.hash,
        paymentId,
        amount: product.price,
        commission,
        buyerId: user!.id,
        sellerId: product.seller.id,
        productId: product.id
      });

      toast.success('Purchase completed successfully!');
      
      // Reload user data to update purchase history
      await loadUser();
      
    } catch (error) {
      console.error('Error buying product:', error);
      toast.error('Failed to complete purchase');
    } finally {
      setBuyingProduct('');
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <h1 className="text-2xl font-bold text-gray-900">CryptoPay</h1>
              <span className="ml-2 text-sm text-gray-500">Crypto Payment Gateway</span>
            </div>
            
            <div className="flex items-center space-x-4">
              {account ? (
                <div className="flex items-center space-x-3">
                  <div className="text-sm">
                    <div className="font-medium text-gray-900">{user?.name || 'Anonymous'}</div>
                    <div className="text-gray-500">{formatAddress(account)}</div>
                  </div>
                  <div className="w-8 h-8 bg-indigo-500 rounded-full flex items-center justify-center">
                    <span className="text-white text-sm font-medium">
                      {user?.name ? user.name[0].toUpperCase() : 'A'}
                    </span>
                  </div>
                </div>
              ) : (
                <button
                  onClick={handleConnectWallet}
                  disabled={loading}
                  className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium disabled:opacity-50"
                >
                  {loading ? 'Connecting...' : 'Connect Wallet'}
                </button>
              )}
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {!account ? (
          // Wallet connection prompt
          <div className="text-center py-12">
            <div className="w-16 h-16 bg-indigo-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Connect Your Wallet</h2>
            <p className="text-gray-600 mb-6">Connect your MetaMask wallet to start buying and selling products</p>
            <button
              onClick={handleConnectWallet}
              disabled={loading}
              className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-3 rounded-lg font-medium disabled:opacity-50"
            >
              {loading ? 'Connecting...' : 'Connect MetaMask'}
            </button>
          </div>
        ) : (
          // Main content
          <div className="space-y-8">
            {/* User Dashboard */}
            {user && (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Dashboard</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h3 className="font-medium text-blue-900 mb-1">Products Sold</h3>
                    <p className="text-2xl font-bold text-blue-600">{user.products?.length || 0}</p>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4">
                    <h3 className="font-medium text-green-900 mb-1">Purchases Made</h3>
                    <p className="text-2xl font-bold text-green-600">{user.purchasesMade?.length || 0}</p>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4">
                    <h3 className="font-medium text-purple-900 mb-1">Sales Made</h3>
                    <p className="text-2xl font-bold text-purple-600">{user.salesMade?.length || 0}</p>
                  </div>
                </div>
              </div>
            )}

            {/* Products Grid */}
            <div className="bg-white rounded-xl shadow-sm p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-xl font-bold text-gray-900">Available Products</h2>
                <button
                  onClick={loadProducts}
                  className="text-indigo-600 hover:text-indigo-700 font-medium"
                >
                  Refresh
                </button>
              </div>

              {products.length === 0 ? (
                <div className="text-center py-8">
                  <p className="text-gray-500">No products available</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {products.map((product) => (
                    <div key={product.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                      {product.imageUrl && (
                        <img
                          src={product.imageUrl}
                          alt={product.name}
                          className="w-full h-48 object-cover rounded-lg mb-4"
                        />
                      )}
                      
                      <h3 className="font-semibold text-gray-900 mb-2">{product.name}</h3>
                      
                      {product.description && (
                        <p className="text-gray-600 text-sm mb-3 line-clamp-2">{product.description}</p>
                      )}
                      
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-lg font-bold text-indigo-600">
                          {formatEth(product.price)} ETH
                        </span>
                        <span className="text-sm text-gray-500">
                          by {formatAddress(product.seller.walletAddress)}
                        </span>
                      </div>
                      
                      <button
                        onClick={() => handleBuyProduct(product)}
                        disabled={buyingProduct === product.id || product.seller.walletAddress === account}
                        className="w-full bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-400 text-white py-2 px-4 rounded-lg font-medium disabled:cursor-not-allowed"
                      >
                        {buyingProduct === product.id ? 'Processing...' : 
                         product.seller.walletAddress === account ? 'Your Product' : 'Buy Now'}
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Purchases */}
            {user?.purchasesMade && user.purchasesMade.length > 0 && (
              <div className="bg-white rounded-xl shadow-sm p-6">
                <h2 className="text-xl font-bold text-gray-900 mb-4">Recent Purchases</h2>
                <div className="space-y-3">
                  {user.purchasesMade.slice(0, 5).map((purchase) => (
                    <div key={purchase.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                      <div>
                        <p className="font-medium text-gray-900">{purchase.product.name}</p>
                        <p className="text-sm text-gray-500">
                          {new Date(purchase.createdAt).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="font-medium text-gray-900">{formatEth(purchase.amount)} ETH</p>
                        <p className="text-sm text-green-600 capitalize">{purchase.status}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}