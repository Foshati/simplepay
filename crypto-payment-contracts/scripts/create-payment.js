const hre = require("hardhat");
const { parseEther } = require("ethers");

async function main() {
  // Get signers
  const [deployer, seller] = await hre.ethers.getSigners();
  
  console.log("Creating payment using account:", deployer.address);
  console.log("Account balance before:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Get the contract instance
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");
  const paymentGateway = PaymentGateway.attach(contractAddress);

  // Create a payment
  const paymentAmount = parseEther("0.1"); // 0.1 ETH
  const productId = "product-123";
  
  console.log(`\nCreating payment of ${paymentAmount.toString()} wei to seller ${seller.address}`);
  console.log(`Product ID: ${productId}`);
  
  // Send the transaction
  const tx = await paymentGateway.createPayment(seller.address, productId, {
    value: paymentAmount
  });
  
  // Wait for the transaction to be mined
  const receipt = await tx.wait();
  console.log(`Transaction confirmed in block ${receipt.blockNumber}`);
  
  // Get the payment event
  const paymentCreatedEvent = receipt.logs
    .filter(log => {
      try {
        return paymentGateway.interface.parseLog(log).name === "PaymentCreated";
      } catch (e) {
        return false;
      }
    })
    .map(log => paymentGateway.interface.parseLog(log))[0];
  
  if (paymentCreatedEvent) {
    const paymentId = paymentCreatedEvent.args[0];
    console.log(`\nPayment created with ID: ${paymentId}`);
  }
  
  // Check balances after payment
  console.log("\n--- Updated Balances ---");
  console.log("Account balance after:", (await deployer.provider.getBalance(deployer.address)).toString());
  console.log("Commission balance:", (await paymentGateway.getCommissionBalance()).toString());
  console.log("Seller balance:", (await paymentGateway.getSellerBalance(seller.address)).toString());
  
  // Get payment details
  const nextPaymentId = await paymentGateway.nextPaymentId();
  const paymentId = nextPaymentId - 1n;
  const payment = await paymentGateway.getPayment(paymentId);
  
  console.log("\n--- Payment Details ---");
  console.log("Payment ID:", paymentId.toString());
  console.log("Buyer:", payment.buyer);
  console.log("Seller:", payment.seller);
  console.log("Amount:", payment.amount.toString());
  console.log("Commission:", payment.commission.toString());
  console.log("Product ID:", payment.productId);
  console.log("Completed:", payment.completed);
  console.log("Timestamp:", payment.timestamp.toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
