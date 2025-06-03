// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

import "@openzeppelin/contracts/security/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

contract PaymentGateway is ReentrancyGuard, Ownable {
    uint256 public constant COMMISSION_RATE = 200; // 2% = 200 basis points
    uint256 public constant BASIS_POINTS = 10000;

    struct Payment {
        address buyer;
        address seller;
        uint256 amount;
        uint256 commission;
        uint256 timestamp;
        string productId;
        bool completed;
    }

    mapping(uint256 => Payment) public payments;
    mapping(address => uint256) public sellerBalances;
    mapping(address => uint256) public commissionBalance;

    uint256 public nextPaymentId = 1;
    address public commissionReceiver;

    event PaymentCreated(
        uint256 indexed paymentId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        string productId
    );

    event PaymentCompleted(
        uint256 indexed paymentId,
        address indexed buyer,
        address indexed seller,
        uint256 amount,
        uint256 commission
    );

    event FundsWithdrawn(address indexed recipient, uint256 amount);

    constructor(address _commissionReceiver) {
        commissionReceiver = _commissionReceiver;
    }

    function createPayment(
        address _seller,
        string memory _productId
    ) external payable nonReentrant {
        require(msg.value > 0, "Payment amount must be greater than 0");
        require(_seller != address(0), "Invalid seller address");
        require(_seller != msg.sender, "Cannot buy from yourself");

        uint256 commission = (msg.value * COMMISSION_RATE) / BASIS_POINTS;
        uint256 sellerAmount = msg.value - commission;

        uint256 paymentId = nextPaymentId++;

        payments[paymentId] = Payment({
            buyer: msg.sender,
            seller: _seller,
            amount: msg.value,
            commission: commission,
            timestamp: block.timestamp,
            productId: _productId,
            completed: false
        });

        // Add to seller balance
        sellerBalances[_seller] += sellerAmount;

        // Add to commission balance
        commissionBalance[commissionReceiver] += commission;

        // Mark as completed
        payments[paymentId].completed = true;

        emit PaymentCreated(
            paymentId,
            msg.sender,
            _seller,
            msg.value,
            _productId
        );
        emit PaymentCompleted(
            paymentId,
            msg.sender,
            _seller,
            sellerAmount,
            commission
        );
    }

    function withdrawSellerFunds() external nonReentrant {
        uint256 balance = sellerBalances[msg.sender];
        require(balance > 0, "No funds to withdraw");

        sellerBalances[msg.sender] = 0;

        (bool success, ) = payable(msg.sender).call{value: balance}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(msg.sender, balance);
    }

    function withdrawCommission() external nonReentrant {
        require(
            msg.sender == commissionReceiver,
            "Only commission receiver can withdraw"
        );

        uint256 balance = commissionBalance[commissionReceiver];
        require(balance > 0, "No commission to withdraw");

        commissionBalance[commissionReceiver] = 0;

        (bool success, ) = payable(commissionReceiver).call{value: balance}("");
        require(success, "Transfer failed");

        emit FundsWithdrawn(commissionReceiver, balance);
    }

    function getPayment(
        uint256 _paymentId
    ) external view returns (Payment memory) {
        return payments[_paymentId];
    }

    function getSellerBalance(address _seller) external view returns (uint256) {
        return sellerBalances[_seller];
    }

    function getCommissionBalance() external view returns (uint256) {
        return commissionBalance[commissionReceiver];
    }

    function updateCommissionReceiver(address _newReceiver) external onlyOwner {
        require(_newReceiver != address(0), "Invalid address");
        commissionReceiver = _newReceiver;
    }
}
