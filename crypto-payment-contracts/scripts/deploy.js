const hre = require("hardhat");

async function main() {
    const [deployer] = await hre.ethers.getSigners();

    console.log("Deploying contracts with account:", deployer.address);

    const PaymentGateway = await hre.ethers.getContractFactory("PaymentGateway");
    const paymentGateway = await PaymentGateway.deploy(deployer.address);

    await paymentGateway.waitForDeployment();

    console.log("PaymentGateway deployed to:", await paymentGateway.getAddress());
}

main().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});