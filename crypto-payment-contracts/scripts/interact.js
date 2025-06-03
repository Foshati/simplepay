const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  
  console.log("Interacting with contracts using account:", deployer.address);
  console.log("Account balance:", (await deployer.provider.getBalance(deployer.address)).toString());

  // Get the contract instance
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");
  const paymentGateway = PaymentGateway.attach(contractAddress);

  // Get contract info
  console.log("\n--- Contract Information ---");
  console.log("Contract address:", await paymentGateway.getAddress());
  console.log("Commission receiver:", await paymentGateway.commissionReceiver());
  console.log("Commission rate:", await paymentGateway.COMMISSION_RATE(), "basis points");
  console.log("Next payment ID:", (await paymentGateway.nextPaymentId()).toString());

  // Get balances
  console.log("\n--- Balances ---");
  console.log("Commission balance:", (await paymentGateway.getCommissionBalance()).toString());
  console.log("Deployer seller balance:", (await paymentGateway.getSellerBalance(deployer.address)).toString());
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
