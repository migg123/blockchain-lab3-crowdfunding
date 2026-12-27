# Blockchain Lab 3 | #1 Crowdfunding

[SpeedRun Ethereum](https://speedrunethereum.com/challenge/crowdfunding) | [Demo](https://lab3-crowdfunding-migg123.vercel.app/crowdfund) | [Contributions](https://lab3-crowdfunding-migg123.vercel.app/contributions)

## Sepolia

- [FundingRecipient](https://sepolia.etherscan.io/address/0x7C7a44275Adb89753d102976cbF8Ff53713803d2#code) | [Deploy](https://sepolia.etherscan.io/tx/0x446a1506bb0739fdfc592655ba99d46109fb24a4faba3c2b9f5e57f46bafb8b1)
- [CrowdFund](https://sepolia.etherscan.io/address/0x035CfBaA0B3D2F342AE1a8b16CEDdD752473379E#code) | [Deploy](https://sepolia.etherscan.io/tx/0x5b0eb9c951d42a3f8bfae1c5891fa1c9e325c0fa3b8302d6022701af5cba3e41)

The campaign runs once for 24 hours on Sepolia or 30 seconds on Hardhat. After the deadline, anyone can call execute. At least 1 ETH forwards the full balance to FundingRecipient. Otherwise each contributor can withdraw their own deposit.

## Local setup

Use Node.js 22.13+ and Corepack. Run `corepack yarn install` and `corepack yarn test`. In separate terminals run `corepack yarn chain`, `corepack yarn deploy` and `corepack yarn start`. Open [Crowdfund](http://localhost:3000/crowdfund). Run `corepack yarn deploy --reset` on localhost to restart the timer.
