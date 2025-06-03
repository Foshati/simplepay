// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract NonCustodialPaymentGateway is ReentrancyGuard, Ownable {
    uint256 public constant COMMISSION_RATE = 200; // 2% = 200 basis points
    uint256 public constant BASIS_POINTS = 10000;

    struct Merchant {
        address walletAddress;
        string businessName;
        bool isActive;
        uint256 totalSales;
        uint256 createdAt;
    }

    struct Payment {
        address buyer;
        address merchant;
        uint256 amount;
        uint256 commission;
        uint256 timestamp;
        string orderId;
        string description;
        bool completed;
    }

    mapping(address => Merchant) public merchants;
    mapping(uint256 => Payment) public payments;
    mapping(address => uint256) public merchantBalances;
    mapping(address => bool) public registeredMerchants;

    uint256 public nextPaymentId = 1;
    address public platformWallet;
    uint256 public totalCommissionCollected;

    event MerchantRegistered(address indexed merchant, string businessName);
    event PaymentCreated(
        uint256 indexed paymentId,
        address indexed buyer,
        address indexed merchant,
        uint256 amount,
        uint256 commission,
        string orderId
    );
    event PaymentCompleted(
        uint256 indexed paymentId,
        address indexed buyer,
        address indexed merchant,
        uint256 amount
    );
    event MerchantWithdrawal(address indexed merchant, uint256 amount);
    event CommissionWithdrawal(address indexed platform, uint256 amount);

    constructor(address _platformWallet) {
        platformWallet = _platformWallet;
    }

    modifier onlyRegisteredMerchant() {
        require(registeredMerchants[msg.sender], "Merchant not registered");
        require(merchants[msg.sender].isActive, "Merchant account inactive");
        _;
    }

    function registerMerchant(
        address _merchantWallet,
        string memory _businessName
    ) external {
        require(_merchantWallet != address(0), "Invalid merchant address");
        require(!registeredMerchants[_merchantWallet], "Merchant already registered");
        require(bytes(_businessName).length > 0, "Business name required");

        merchants[_merchantWallet] = Merchant({
            walletAddress: _merchantWallet,
            businessName: _businessName,
            isActive: true,
            totalSales: 0,
            createdAt: block.timestamp
        });

        registeredMerchants[_merchantWallet] = true;

        emit MerchantRegistered(_merchantWallet, _businessName);
    }

    function createPayment(
        address _merchantWallet,
        string memory _orderId,
        string memory _description
    ) external payable nonReentrant {
        require(msg.value > 0, "Payment amount must be greater than 0");
        require(_merchantWallet != address(0), "Invalid merchant address");
        require(registeredMerchants[_merchantWallet], "Merchant not registered");
        require(merchants[_merchantWallet].isActive, "Merchant inactive");
        require(_merchantWallet != msg.sender, "Cannot pay to yourself");
        require(bytes(_orderId).length > 0, "Order ID required");

        uint256 commission = (msg.value * COMMISSION_RATE) / BASIS_POINTS;
        uint256 merchantAmount = msg.value - commission;

        uint256 paymentId = nextPaymentId++;

        payments[paymentId] = Payment({
            buyer: msg.sender,
            merchant: _merchantWallet,
            amount: msg.value,
            commission: commission,
            timestamp: block.timestamp,
            orderId: _orderId,
            description: _description,
            completed: false
        });

        // Add to merchant balance
        merchantBalances[_merchantWallet] += merchantAmount;
        
        // Update merchant stats
        merchants[_merchantWallet].totalSales += msg.value;
        
        // Add commission to platform
        totalCommissionCollected += commission;

        // Mark payment as completed
        payments[paymentId].completed = true;

        // Transfer commission to platform wallet immediately
        (bool commissionSent, ) = payable(platformWallet).call{value: commission}("");
        require(commissionSent, "Commission transfer failed");

        emit PaymentCreated(
            paymentId,
            msg.sender,
            _merchantWallet,
            msg.value,
            commission,
            _orderId
        );
        
        emit PaymentCompleted(paymentId, msg.sender, _merchantWallet, merchantAmount);
    }

    function withdrawMerchantFunds() external nonReentrant onlyRegisteredMerchant {
        uint256 balance = merchantBalances[msg.sender];
        require(balance > 0, "No funds to withdraw");

        merchantBalances[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: balance}("");
        require(success, "Transfer failed");

        emit MerchantWithdrawal(msg.sender, balance);
    }

    function getMerchantBalance(address _merchant) external view returns (uint256) {
        return merchantBalances[_merchant];
    }

    function getMerchantInfo(address _merchant) external view returns (Merchant memory) {
        require(registeredMerchants[_merchant], "Merchant not registered");
        return merchants[_merchant];
    }

    function getPayment(uint256 _paymentId) external view returns (Payment memory) {
        return payments[_paymentId];
    }

    function deactivateMerchant(address _merchant) external onlyOwner {
        require(registeredMerchants[_merchant], "Merchant not registered");
        merchants[_merchant].isActive = false;
    }

    function activateMerchant(address _merchant) external onlyOwner {
        require(registeredMerchants[_merchant], "Merchant not registered");
        merchants[_merchant].isActive = true;
    }

    function updatePlatformWallet(address _newPlatformWallet) external onlyOwner {
        require(_newPlatformWallet != address(0), "Invalid address");
        platformWallet = _newPlatformWallet;
    }

    function getTotalCommission() external view returns (uint256) {
        return totalCommissionCollected;
    }

    // Emergency functions
    function emergencyWithdraw() external onlyOwner {
        uint256 balance = address(this).balance;
        require(balance > 0, "No funds to withdraw");
        
        (bool success, ) = payable(owner()).call{value: balance}("");
        require(success, "Emergency withdrawal failed");
    }

    receive() external payable {
        revert("Direct payments not allowed");
    }
}