import { ethers } from 'ethers';

// Smart Contract Configuration
export const CONTRACT_ADDRESS = process.env.NEXT_PUBLIC_CONTRACT_ADDRESS || '';
export const CONTRACT_ABI = [
    "function createPayment(address _seller, string memory _productId) external payable",
    "function getPayment(uint256 _paymentId) external view returns (tuple(address buyer, address seller, uint256 amount, uint256 commission, uint256 timestamp, string productId, bool completed))",
    "function getSellerBalance(address _seller) external view returns (uint256)",
    "function withdrawSellerFunds() external",
    "event PaymentCreated(uint256 indexed paymentId, address indexed buyer, address indexed seller, uint256 amount, string productId)",
    "event PaymentCompleted(uint256 indexed paymentId, address indexed buyer, address indexed seller, uint256 amount, uint256 commission)"
];

// Web3 Provider
export const getProvider = () => {
    if (typeof window !== 'undefined' && window.ethereum) {
        return new ethers.BrowserProvider(window.ethereum);
    }
    throw new Error('MetaMask not found');
};

// Get Signer
export const getSigner = async () => {
    const provider = getProvider();
    return await provider.getSigner();
};

// Get Contract Instance
export const getContract = async (needsSigner = false) => {
    if (needsSigner) {
        const signer = await getSigner();
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
    } else {
        const provider = getProvider();
        return new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, provider);
    }
};

// Connect Wallet
export const connectWallet = async () => {
    try {
        if (!window.ethereum) {
            throw new Error('MetaMask not found');
        }

        const accounts = await window.ethereum.request({
            method: 'eth_requestAccounts',
        });

        return accounts[0];
    } catch (error) {
        console.error('Error connecting wallet:', error);
        throw error;
    }
};

// Get Account
export const getAccount = async () => {
    try {
        const signer = await getSigner();
        return await signer.getAddress();
    } catch (error) {
        console.error('Error getting account:', error);
        return null;
    }
};

// Create Payment
export const createPayment = async (
    sellerAddress: string,
    productId: string,
    amount: string
) => {
    try {
        const contract = await getContract(true);
        const amountInWei = ethers.parseEther(amount);

        const tx = await contract.createPayment(sellerAddress, productId, {
            value: amountInWei
        });

        return await tx.wait();
    } catch (error) {
        console.error('Error creating payment:', error);
        throw error;
    }
};

// Get Seller Balance
export const getSellerBalance = async (address: string) => {
    try {
        const contract = await getContract();
        const balance = await contract.getSellerBalance(address);
        return ethers.formatEther(balance);
    } catch (error) {
        console.error('Error getting seller balance:', error);
        return '0';
    }
};

// Withdraw Seller Funds
export const withdrawSellerFunds = async () => {
    try {
        const contract = await getContract(true);
        const tx = await contract.withdrawSellerFunds();
        return await tx.wait();
    } catch (error) {
        console.error('Error withdrawing funds:', error);
        throw error;
    }
};

// Format Address
export const formatAddress = (address: string) => {
    if (!address) return '';
    return `${address.slice(0, 6)}...${address.slice(-4)}`;
};

// Format ETH Amount
export const formatEth = (amount: string | number) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    return num.toFixed(4);
};