import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { ethers } from 'ethers';
import { z } from 'zod';

dotenv.config();

const app = express();
const prisma = new PrismaClient();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors());
app.use(express.json());

// Smart Contract Configuration
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || '';
const CONTRACT_ABI = [
  "function createPayment(address _seller, string memory _productId) external payable",
  "function getPayment(uint256 _paymentId) external view returns (tuple(address buyer, address seller, uint256 amount, uint256 commission, uint256 timestamp, string productId, bool completed))",
  "function getSellerBalance(address _seller) external view returns (uint256)",
  "function withdrawSellerFunds() external",
  "event PaymentCreated(uint256 indexed paymentId, address indexed buyer, address indexed seller, uint256 amount, string productId)",
  "event PaymentCompleted(uint256 indexed paymentId, address indexed buyer, address indexed seller, uint256 amount, uint256 commission)"
];

// Validation Schemas
const CreateUserSchema = z.object({
  walletAddress: z.string().min(42).max(42),
  name: z.string().optional(),
  email: z.string().email().optional()
});

const CreateProductSchema = z.object({
  name: z.string().min(1),
  description: z.string().optional(),
  price: z.number().positive(),
  imageUrl: z.string().url().optional(),
  sellerId: z.string()
});

const CreatePurchaseSchema = z.object({
  txHash: z.string(),
  paymentId: z.number(),
  amount: z.number().positive(),
  commission: z.number().positive(),
  buyerId: z.string(),
  sellerId: z.string(),
  productId: z.string()
});

// Type definitions for request parameters
interface UserParams {
  walletAddress: string;
}

interface ProductParams {
  id: string;
}

interface PurchaseParams {
  txHash: string;
}

interface SellerBalanceParams {
  address: string;
}

// Routes

// User Routes
app.post('/api/users', async (req: Request, res: Response): Promise<void> => {
  try {
    const userData = CreateUserSchema.parse(req.body);
    
    const existingUser = await prisma.user.findUnique({
      where: { walletAddress: userData.walletAddress }
    });
    
    if (existingUser) {
      res.status(400).json({ error: 'User already exists' });
      return;
    }
    
    const user = await prisma.user.create({
      data: userData
    });
    
    res.json(user);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error creating user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/users/:walletAddress', async (req: Request<UserParams>, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;
    
    const user = await prisma.user.findUnique({
      where: { walletAddress },
      include: {
        products: true,
        purchasesMade: {
          include: { product: true }
        },
        salesMade: {
          include: { product: true }
        }
      }
    });
    
    if (!user) {
      res.status(404).json({ error: 'User not found' });
      return;
    }
    
    res.json(user);
  } catch (error) {
    console.error('Error getting user:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Product Routes
app.post('/api/products', async (req: Request, res: Response): Promise<void> => {
  try {
    const productData = CreateProductSchema.parse(req.body);
    
    const product = await prisma.product.create({
      data: productData,
      include: { seller: true }
    });
    
    res.json(product);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error creating product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/products', async (req: Request, res: Response): Promise<void> => {
  try {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { seller: true },
      orderBy: { createdAt: 'desc' }
    });
    
    res.json(products);
  } catch (error) {
    console.error('Error getting products:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/products/:id', async (req: Request<ProductParams>, res: Response): Promise<void> => {
  try {
    const { id } = req.params;
    
    const product = await prisma.product.findUnique({
      where: { id },
      include: { seller: true }
    });
    
    if (!product) {
      res.status(404).json({ error: 'Product not found' });
      return;
    }
    
    res.json(product);
  } catch (error) {
    console.error('Error getting product:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Purchase Routes
app.post('/api/purchases', async (req: Request, res: Response): Promise<void> => {
  try {
    const purchaseData = CreatePurchaseSchema.parse(req.body);
    
    const purchase = await prisma.purchase.create({
      data: {
        ...purchaseData,
        status: 'completed'
      },
      include: {
        buyer: true,
        seller: true,
        product: true
      }
    });
    
    res.json(purchase);
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error creating purchase:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.get('/api/purchases/:txHash', async (req: Request<PurchaseParams>, res: Response): Promise<void> => {
  try {
    const { txHash } = req.params;
    
    const purchase = await prisma.purchase.findUnique({
      where: { txHash },
      include: {
        buyer: true,
        seller: true,
        product: true
      }
    });
    
    if (!purchase) {
      res.status(404).json({ error: 'Purchase not found' });
      return;
    }
    
    res.json(purchase);
  } catch (error) {
    console.error('Error getting purchase:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Blockchain interaction routes
app.get('/api/contract/seller-balance/:address', async (req: Request<SellerBalanceParams>, res: Response): Promise<void> => {
  try {
    const { address } = req.params;
    
    if (!CONTRACT_ADDRESS) {
      res.status(500).json({ error: 'Contract address not configured' });
      return;
    }
    
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || 'http://localhost:8545');
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    
    const balance = await contract.getSellerBalance(address);
    
    res.json({
      address,
      balance: ethers.formatEther(balance),
      balanceWei: balance.toString()
    });
  } catch (error) {
    console.error('Error getting seller balance:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
});

// Health check
app.get('/health', (req: Request, res: Response): void => {
  res.json({ status: 'OK', timestamp: new Date().toISOString() });
});

// Error handling middleware
app.use((err: Error, req: Request, res: Response, next: NextFunction): void => {
  console.error('Unhandled error:', err);
  res.status(500).json({ error: 'Internal server error' });
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});