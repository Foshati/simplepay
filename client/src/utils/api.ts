import axios from 'axios';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Types
export interface User {
  id: string;
  walletAddress: string;
  name?: string;
  email?: string;
  createdAt: string;
  updatedAt: string;
  products: Product[];
  purchasesMade: Purchase[];
  salesMade: Purchase[];
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  sellerId: string;
  seller: User;
  purchases?: Purchase[];
}

export interface Purchase {
  id: string;
  txHash: string;
  paymentId: number;
  amount: number;
  commission: number;
  status: string;
  createdAt: string;
  updatedAt: string;
  buyerId: string;
  buyer: User;
  sellerId: string;
  seller: User;
  productId: string;
  product: Product;
}

// API Functions

// User API
export const createUser = async (userData: {
  walletAddress: string;
  name?: string;
  email?: string;
}): Promise<User> => {
  const response = await api.post('/api/users', userData);
  return response.data;
};

export const getUser = async (walletAddress: string): Promise<User> => {
  const response = await api.get(`/api/users/${walletAddress}`);
  return response.data;
};

// Product API
export const createProduct = async (productData: {
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  sellerId: string;
}): Promise<Product> => {
  const response = await api.post('/api/products', productData);
  return response.data;
};

export const getProducts = async (): Promise<Product[]> => {
  const response = await api.get('/api/products');
  return response.data;
};

export const getProduct = async (id: string): Promise<Product> => {
  const response = await api.get(`/api/products/${id}`);
  return response.data;
};

// Purchase API
export const createPurchase = async (purchaseData: {
  txHash: string;
  paymentId: number;
  amount: number;
  commission: number;
  buyerId: string;
  sellerId: string;
  productId: string;
}): Promise<Purchase> => {
  const response = await api.post('/api/purchases', purchaseData);
  return response.data;
};

export const getPurchase = async (txHash: string): Promise<Purchase> => {
  const response = await api.get(`/api/purchases/${txHash}`);
  return response.data;
};

// Blockchain API
export const getSellerBalanceFromAPI = async (address: string): Promise<{
  address: string;
  balance: string;
  balanceWei: string;
}> => {
  const response = await api.get(`/api/contract/seller-balance/${address}`);
  return response.data;
};