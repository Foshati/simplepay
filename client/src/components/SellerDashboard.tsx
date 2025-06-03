 'use client';

import { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';
import { createProduct, Product, User } from '@/utils/api';
import { getSellerBalance, withdrawSellerFunds, formatEth } from '@/utils/web3';

interface SellerDashboardProps {
  user: User;
  onProductCreated: () => void;
}

export default function SellerDashboard({ user, onProductCreated }: SellerDashboardProps) {
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [sellerBalance, setSellerBalance] = useState('0');
  const [withdrawing, setWithdrawing] = useState(false);
  const [loading, setLoading] = useState(false);
  
  // Form state
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    price: '',
    imageUrl: ''
  });

  useEffect(() => {
    loadSellerBalance();
  }, [user.walletAddress]);

  const loadSellerBalance = async () => {
    try {
      const balance = await getSellerBalance(user.walletAddress);
      setSellerBalance(balance);
    } catch (error) {
      console.error('Error loading seller balance:', error);
    }
  };

  const handleCreateProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.price) {
      toast.error('Name and price are required');
      return;
    }

    try {
      setLoading(true);
      
      await createProduct({
        name: formData.name,
        description: formData.description,
        price: parseFloat(formData.price),
        imageUrl: formData.imageUrl || undefined,
        sellerId: user.id
      });

      toast.success('Product created successfully!');
      
      // Reset form
      setFormData({
        name: '',
        description: '',
        price: '',
        imageUrl: ''
      });
      
      setShowCreateForm(false);
      onProductCreated();
      
    } catch (error) {
      console.error('Error creating product:', error);
      toast.error('Failed to create product');
    } finally {
      setLoading(false);
    }
  };

  const handleWithdraw = async () => {
    try {
      setWithdrawing(true);
      toast.loading('Processing withdrawal...', { duration: 2000 });
      
      await withdrawSellerFunds();
      
      toast.success('Funds withdrawn successfully!');
      await loadSellerBalance();
      
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      toast.error('Failed to withdraw funds');
    } finally {
      setWithdrawing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Seller Stats */}
      <div className="bg-gradient-to-r from-green-400 to-blue-500 rounded-xl p-6 text-white">
        <h2 className="text-2xl font-bold mb-4">Seller Dashboard</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h3 className="text-lg font-semibold mb-2">Available Balance</h3>
            <p className="text-3xl font-bold">{formatEth(sellerBalance)} ETH</p>
            
            {parseFloat(sellerBalance) > 0 && (
              <button
                onClick={handleWithdraw}
                disabled={withdrawing}
                className="mt-3 bg-white text-green-600 px-4 py-2 rounded-lg font-medium hover:bg-gray-100 disabled:opacity-50"
              >
                {withdrawing ? 'Withdrawing...' : 'Withdraw Funds'}
              </button>
            )}
          </div>
          
          <div>
            <h3 className="text-lg font-semibold mb-2">Your Stats</h3>
            <div className="space-y-1">
              <p>Products Listed: {user.products?.length || 0}</p>
              <p>Total Sales: {user.salesMade?.length || 0}</p>
              <p>Revenue: {user.salesMade?.reduce((sum, sale) => sum + sale.amount, 0)?.toFixed(4) || '0'} ETH</p>
            </div>
          </div>
        </div>
      </div>

      {/* Create Product Button */}
      <div className="flex justify-between items-center">
        <h2 className="text-xl font-bold text-gray-900">Your Products</h2>
        <button
          onClick={() => setShowCreateForm(!showCreateForm)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white px-4 py-2 rounded-lg font-medium"
        >
          {showCreateForm ? 'Cancel' : 'Add New Product'}
        </button>
      </div>

      {/* Create Product Form */}
      {showCreateForm && (
        <div className="bg-white rounded-xl shadow-sm p-6 border">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Create New Product</h3>
          
          <form onSubmit={handleCreateProduct} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter product name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="Enter product description"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Price (ETH) *
              </label>
              <input
                type="number"
                step="0.0001"
                min="0"
                value={formData.price}
                onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="0.01"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Image URL
              </label>
              <input
                type="url"
                value={formData.imageUrl}
                onChange={(e) => setFormData({ ...formData, imageUrl: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                placeholder="https://example.com/image.jpg"
              />
            </div>

            <div className="flex space-x-3">
              <button
                type="submit"
                disabled={loading}
                className="bg-indigo-600 hover:bg-indigo-700 text-white px-6 py-2 rounded-lg font-medium disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Product'}
              </button>
              
              <button
                type="button"
                onClick={() => setShowCreateForm(false)}
                className="bg-gray-200 hover:bg-gray-300 text-gray-800 px-6 py-2 rounded-lg font-medium"
              >
                Cancel
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Products List */}
      <div className="bg-white rounded-xl shadow-sm p-6">
        {user.products && user.products.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {user.products.map((product) => (
              <div key={product.id} className="border border-gray-200 rounded-lg p-4">
                {product.imageUrl && (
                  <img
                    src={product.imageUrl}
                    alt={product.name}
                    className="w-full h-32 object-cover rounded-lg mb-3"
                  />
                )}
                
                <h4 className="font-semibold text-gray-900 mb-1">{product.name}</h4>
                
                {product.description && (
                  <p className="text-gray-600 text-sm mb-2 line-clamp-2">{product.description}</p>
                )}
                
                <div className="flex justify-between items-center">
                  <span className="font-bold text-indigo-600">{formatEth(product.price)} ETH</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    product.isActive 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {product.isActive ? 'Active' : 'Inactive'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center py-8">
            <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
              </svg>
            </div>
            <p className="text-gray-500">You haven't created any products yet</p>
            <button
              onClick={() => setShowCreateForm(true)}
              className="mt-3 text-indigo-600 hover:text-indigo-700 font-medium"
            >
              Create your first product
            </button>
          </div>
        )}
      </div>

      {/* Recent Sales */}
      {user.salesMade && user.salesMade.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Recent Sales</h3>
          <div className="space-y-3">
            {user.salesMade.slice(0, 5).map((sale) => (
              <div key={sale.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{sale.product.name}</p>
                  <p className="text-sm text-gray-500">
                    Sold to {sale.buyer.walletAddress.slice(0, 6)}...{sale.buyer.walletAddress.slice(-4)}
                  </p>
                  <p className="text-sm text-gray-500">
                    {new Date(sale.createdAt).toLocaleDateString()}
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-medium text-gray-900">{formatEth(sale.amount)} ETH</p>
                  <p className="text-sm text-gray-500">Commission: {formatEth(sale.commission)} ETH</p>
                  <p className="text-sm text-green-600 capitalize">{sale.status}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}