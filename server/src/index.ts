import express, { Request, Response, NextFunction } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { PrismaClient } from '@prisma/client';
import { ethers } from 'ethers';
import { z } from 'zod';
import QRCode from 'qrcode';
import crypto from 'crypto';
import axios from 'axios';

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
  "function registerMerchant(address _merchantWallet, string memory _businessName) external",
  "function createPayment(address _merchantWallet, string memory _orderId, string memory _description) external payable",
  "function getMerchantBalance(address _merchant) external view returns (uint256)",
  "function getMerchantInfo(address _merchant) external view returns (tuple(address walletAddress, string businessName, bool isActive, uint256 totalSales, uint256 createdAt))",
  "function withdrawMerchantFunds() external",
  "event MerchantRegistered(address indexed merchant, string businessName)",
  "event PaymentCreated(uint256 indexed paymentId, address indexed buyer, address indexed merchant, uint256 amount, uint256 commission, string orderId)",
  "event PaymentCompleted(uint256 indexed paymentId, address indexed buyer, address indexed merchant, uint256 amount)"
];

// Validation Schemas
const RegisterMerchantSchema = z.object({
  walletAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/, 'Invalid wallet address'),
  businessName: z.string().min(1, 'Business name is required'),
  email: z.string().email().optional(),
  website: z.string().url().optional(),
  description: z.string().optional(),
  webhookUrl: z.string().url().optional()
});

const CreatePaymentLinkSchema = z.object({
  title: z.string().min(1, 'Title is required'),
  description: z.string().optional(),
  amount: z.number().positive('Amount must be positive'),
  orderId: z.string().optional(),
  expiresAt: z.string().datetime().optional(),
  maxUses: z.number().positive().optional(),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
  webhookUrl: z.string().url().optional(),
  customData: z.object({}).optional()
});

const ProcessPaymentSchema = z.object({
  txHash: z.string(),
  paymentId: z.number(),
  amount: z.number().positive(),
  commission: z.number().positive(),
  buyerAddress: z.string().regex(/^0x[a-fA-F0-9]{40}$/),
  orderId: z.string().optional(),
  description: z.string().optional(),
  customData: z.object({}).optional()
});

// Helper Functions
const generateApiKey = (): string => {
  return crypto.randomBytes(32).toString('hex');
};

const generateQRCode = async (text: string): Promise<string> => {
  try {
    return await QRCode.toDataURL(text);
  } catch (error) {
    throw new Error('Failed to generate QR code');
  }
};

const sendWebhook = async (url: string, payload: any, merchantId: string) => {
  try {
    const response = await axios.post(url, payload, {
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': 'CryptoPaymentGateway/1.0'
      }
    });

    // Log webhook
    await prisma.webhookLog.create({
      data: {
        merchantId,
        url,
        payload,
        response: response.data,
        statusCode: response.status,
        success: true
      }
    });

    return true;
  } catch (error: any) {
    // Log failed webhook
    await prisma.webhookLog.create({
      data: {
        merchantId,
        url,
        payload,
        response: error.response?.data || null,
        statusCode: error.response?.status || 0,
        success: false
      }
    });

    return false;
  }
};

// Routes

// Merchant Registration
app.post('/api/merchants/register', async (req: Request, res: Response): Promise<void> => {
  try {
    const merchantData = RegisterMerchantSchema.parse(req.body);

    const existingMerchant = await prisma.merchant.findUnique({
      where: { walletAddress: merchantData.walletAddress }
    });

    if (existingMerchant) {
      res.status(400).json({ error: 'Merchant already registered' });
      return;
    }

    const merchant = await prisma.merchant.create({
      data: {
        ...merchantData,
        apiKey: generateApiKey()
      }
    });

    res.json({
      id: merchant.id,
      walletAddress: merchant.walletAddress,
      businessName: merchant.businessName,
      apiKey: merchant.apiKey,
      isActive: merchant.isActive,
      createdAt: merchant.createdAt
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error registering merchant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Merchant Info
app.get('/api/merchants/:walletAddress', async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;

    const merchant = await prisma.merchant.findUnique({
      where: { walletAddress },
      include: {
        paymentLinks: {
          where: { isActive: true },
          orderBy: { createdAt: 'desc' }
        },
        transactions: {
          orderBy: { createdAt: 'desc' },
          take: 10
        }
      }
    });

    if (!merchant) {
      res.status(404).json({ error: 'Merchant not found' });
      return;
    }

    res.json(merchant);
  } catch (error) {
    console.error('Error getting merchant:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Create Payment Link
app.post('/api/merchants/:walletAddress/payment-links', async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;
    const paymentData = CreatePaymentLinkSchema.parse(req.body);

    const merchant = await prisma.merchant.findUnique({
      where: { walletAddress }
    });

    if (!merchant) {
      res.status(404).json({ error: 'Merchant not found' });
      return;
    }

    const paymentLink = await prisma.paymentLink.create({
      data: {
        ...paymentData,
        merchantId: merchant.id,
        expiresAt: paymentData.expiresAt ? new Date(paymentData.expiresAt) : undefined
      }
    });

    // Generate payment URL and QR code
    const paymentUrl = `${process.env.FRONTEND_URL}/pay/${paymentLink.linkId}`;
    const qrCode = await generateQRCode(paymentUrl);

    res.json({
      ...paymentLink,
      paymentUrl,
      qrCode
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error creating payment link:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Payment Link Info
app.get('/api/payment-links/:linkId', async (req: Request, res: Response): Promise<void> => {
  try {
    const { linkId } = req.params;

    const paymentLink = await prisma.paymentLink.findUnique({
      where: { linkId },
      include: {
        merchant: {
          select: {
            businessName: true,
            walletAddress: true,
            logo: true
          }
        }
      }
    });

    if (!paymentLink) {
      res.status(404).json({ error: 'Payment link not found' });
      return;
    }

    if (!paymentLink.isActive) {
      res.status(400).json({ error: 'Payment link is inactive' });
      return;
    }

    if (paymentLink.expiresAt && paymentLink.expiresAt < new Date()) {
      res.status(400).json({ error: 'Payment link has expired' });
      return;
    }

    if (paymentLink.maxUses && paymentLink.currentUses >= paymentLink.maxUses) {
      res.status(400).json({ error: 'Payment link usage limit reached' });
      return;
    }

    res.json(paymentLink);
  } catch (error) {
    console.error('Error getting payment link:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Process Payment
app.post('/api/payments/process', async (req: Request, res: Response): Promise<void> => {
  try {
    const paymentData = ProcessPaymentSchema.parse(req.body);
    const { linkId } = req.body;

    let paymentLink = null;
    let merchant = null;

    if (linkId) {
      paymentLink = await prisma.paymentLink.findUnique({
        where: { linkId },
        include: { merchant: true }
      });

      if (!paymentLink) {
        res.status(404).json({ error: 'Payment link not found' });
        return;
      }

      merchant = paymentLink.merchant;
    } else {
      // Direct payment without link
      const { merchantWalletAddress } = req.body;
      merchant = await prisma.merchant.findUnique({
        where: { walletAddress: merchantWalletAddress }
      });

      if (!merchant) {
        res.status(404).json({ error: 'Merchant not found' });
        return;
      }
    }

    // Create transaction record
    const transaction = await prisma.transaction.create({
      data: {
        txHash: paymentData.txHash,
        paymentId: paymentData.paymentId,
        amount: paymentData.amount,
        commission: paymentData.commission,
        merchantAmount: paymentData.amount - paymentData.commission,
        buyerAddress: paymentData.buyerAddress,
        merchantAddress: merchant.walletAddress,
        orderId: paymentData.orderId,
        description: paymentData.description,
        status: 'completed',
        merchantId: merchant.id,
        paymentLinkId: paymentLink?.id,
        customData: paymentData.customData,
        userAgent: req.headers['user-agent'],
        ipAddress: req.ip
      }
    });

    // Update merchant statistics
    await prisma.merchant.update({
      where: { id: merchant.id },
      data: {
        totalSales: { increment: paymentData.amount },
        totalOrders: { increment: 1 }
      }
    });

    // Update payment link usage
    if (paymentLink) {
      await prisma.paymentLink.update({
        where: { id: paymentLink.id },
        data: {
          currentUses: { increment: 1 }
        }
      });
    }

    // Send webhook if configured
    const webhookUrl = paymentLink?.webhookUrl || merchant.webhookUrl;
    if (webhookUrl) {
      const webhookPayload = {
        event: 'payment.completed',
        transaction: {
          id: transaction.id,
          txHash: transaction.txHash,
          amount: transaction.amount,
          merchantAmount: transaction.merchantAmount,
          commission: transaction.commission,
          buyerAddress: transaction.buyerAddress,
          orderId: transaction.orderId,
          status: transaction.status,
          createdAt: transaction.createdAt
        },
        merchant: {
          id: merchant.id,
          walletAddress: merchant.walletAddress,
          businessName: merchant.businessName
        }
      };

      // Send webhook asynchronously
      sendWebhook(webhookUrl, webhookPayload, merchant.id).catch(console.error);
    }

    res.json({
      success: true,
      transaction: {
        id: transaction.id,
        txHash: transaction.txHash,
        amount: transaction.amount,
        status: transaction.status,
        createdAt: transaction.createdAt
      }
    });

  } catch (error) {
    if (error instanceof z.ZodError) {
      res.status(400).json({ error: 'Invalid data', details: error.errors });
      return;
    }
    console.error('Error processing payment:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get Merchant Balance
app.get('/api/merchants/:walletAddress/balance', async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;

    if (!CONTRACT_ADDRESS) {
      res.status(500).json({ error: 'Contract address not configured' });
      return;
    }

    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || 'http://localhost:8545');
    const contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);

    const balance = await contract.getMerchantBalance(walletAddress);

    res.json({
      walletAddress,
      balance: ethers.formatEther(balance),
      balanceWei: balance.toString()
    });
  } catch (error) {
    console.error('Error getting merchant balance:', error);
    res.status(500).json({ error: 'Failed to get balance' });
  }
});

// Get Merchant Transactions
app.get('/api/merchants/:walletAddress/transactions', async (req: Request, res: Response): Promise<void> => {
  try {
    const { walletAddress } = req.params;
    const { page = '1', limit = '10', status } = req.query;

    const merchant = await prisma.merchant.findUnique({
      where: { walletAddress }
    });

    if (!merchant) {
      res.status(404).json({ error: 'Merchant not found' });
      return;
    }

    const skip = (parseInt(page as string) - 1) * parseInt(limit as string);
    const take = parseInt(limit as string);

    const where: any = { merchantId: merchant.id };
    if (status) {
      where.status = status;
    }

    const transactions = await prisma.transaction.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip,
      take,
      include: {
        paymentLink: {
          select: {
            title: true,
            linkId: true
          }
        }
      }
    });

    const total = await prisma.transaction.count({ where });

    res.json({
      transactions,
      pagination: {
        page: parseInt(page as string),
        limit: parseInt(limit as string),
        total,
        pages: Math.ceil(total / take)
      }
    });
  } catch (error) {
    console.error('Error getting transactions:', error);
    res.status(500).json({ error: 'Internal server error' });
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
  console.log(`🚀 Payment Gateway Server running on port ${PORT}`);
  console.log(`📊 Database: MongoDB`);
  console.log(`🔗 Contract: ${CONTRACT_ADDRESS || 'Not configured'}`);
});