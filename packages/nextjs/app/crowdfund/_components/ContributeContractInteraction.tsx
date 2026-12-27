"use client";

import { useState } from "react";
import { ETHToPrice } from "./EthToPrice";
import { Address } from "@scaffold-ui/components";
import { useWatchBalance } from "@scaffold-ui/hooks";
import humanizeDuration from "humanize-duration";
import { formatEther, parseEther } from "viem";
import { useAccount } from "wagmi";
import { useDeployedContractInfo, useScaffoldReadContract, useScaffoldWriteContract } from "~~/hooks/scaffold-eth";
import { useTargetNetwork } from "~~/hooks/scaffold-eth/useTargetNetwork";

export const ContributeContractInteraction = ({ address }: { address?: string }) => {
  const { address: connectedAddress } = useAccount();

  const { data: crowdFundContract } = useDeployedContractInfo({ contractName: "CrowdFund" });
  const { data: fundingRecipientContract } = useDeployedContractInfo({ contractName: "FundingRecipient" });

  const { data: crowdFundContractBalance } = useWatchBalance({ address: crowdFundContract?.address });
  const { data: fundingRecipientBalance } = useWatchBalance({ address: fundingRecipientContract?.address });

  const { targetNetwork } = useTargetNetwork();

  const { data: threshold } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "threshold",
    watch: true,
  });

  const { data: timeLeft } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "timeLeft",
    watch: true,
  });

  const { data: myContribution } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "balances",
    args: [connectedAddress],
    watch: true,
  });

  const { data: isFundingCompleted } = useScaffoldReadContract({
    contractName: "FundingRecipient",
    functionName: "completed",
    watch: true,
  });

  const { data: refundsOpen } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "openToWithdraw",
    watch: true,
  });

  const { data: funded } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "funded",
    watch: true,
  });

  const cancelled = isFundingCompleted && funded === false;
  const { data: deadline } = useScaffoldReadContract({
    contractName: "CrowdFund",
    functionName: "deadline",
    watch: false,
  });

  const [amount, setAmount] = useState("0.001");
  const validAmount = /^\d+(\.\d{1,18})?$/.test(amount) && parseEther(amount) > 0n;
  const active = timeLeft !== undefined && timeLeft > 0n && isFundingCompleted === false && refundsOpen === false;
  const { writeContractAsync, isMining } = useScaffoldWriteContract({ contractName: "CrowdFund" });

  return (
    <div className="flex items-center flex-col flex-grow w-full px-4 gap-12">
      {funded && (
        <div className="flex flex-col items-center gap-2 bg-base-100 shadow-lg shadow-secondary border-8 border-secondary p-6 mt-12 w-full max-w-lg">
          <p className="block m-0 font-semibold">🎉 Crowdfunding contract triggered FundingRecipient 🎉</p>
          <div className="flex items-center">
            <ETHToPrice
              value={fundingRecipientBalance ? formatEther(fundingRecipientBalance.value) : undefined}
              className="text-[1rem]"
            />
            <p className="block m-0 text-lg -ml-1">received</p>
          </div>
        </div>
      )}

      <div
        className={`flex flex-col items-center space-y-8 bg-base-100 shadow-lg shadow-secondary border-8 border-secondary p-6 w-full max-w-lg ${
          !isFundingCompleted ? "mt-24" : ""
        }`}
      >
        <div className="flex flex-col w-full items-center">
          <p className="block text-2xl mt-0 mb-2 font-semibold">CrowdFund Contract</p>
          <Address address={address} size="xl" chain={targetNetwork} />
          {deadline !== undefined && (
            <p className="m-0 text-sm">Deadline: {new Date(Number(deadline) * 1000).toLocaleString()}</p>
          )}
          <p className="text-center text-sm" role="status">
            {cancelled
              ? "Recipient already closed. Withdraw your contribution."
              : funded
                ? "Funded"
                : refundsOpen
                  ? "Target missed. Contributors can withdraw their ETH."
                  : timeLeft === 0n
                    ? "Time is up. Click Execute to settle the campaign."
                    : "Contribute before the deadline."}
          </p>
        </div>

        <div className="flex items-start justify-around w-full">
          <div className="flex flex-col items-center justify-center w-1/2">
            <p className="block text-xl mt-0 mb-1 font-semibold">Time Left</p>
            <p className="m-0 p-0">
              {timeLeft === undefined
                ? "Loading..."
                : timeLeft
                  ? `${humanizeDuration(Number(timeLeft) * 1000)}`
                  : "DONE"}
            </p>
          </div>

          <div className="flex flex-col items-center w-1/2">
            <p className="block text-xl mt-0 mb-1 font-semibold">You Contributed</p>
            <span>
              {myContribution ? formatEther(myContribution) : 0} {targetNetwork.nativeCurrency.symbol}
            </span>
          </div>
        </div>

        <div className="flex flex-col items-center shrink-0 w-full">
          <p className="block text-xl mt-0 mb-1 font-semibold">Campaign Balance</p>
          <div className="flex space-x-2">
            <ETHToPrice value={crowdFundContractBalance ? formatEther(crowdFundContractBalance.value) : undefined} />
            <span>/</span>
            <ETHToPrice value={threshold ? formatEther(threshold) : undefined} />
          </div>
        </div>

        <div className="flex flex-col space-y-5">
          <div className="flex space-x-7">
            <button
              disabled={
                !connectedAddress ||
                isMining ||
                timeLeft !== 0n ||
                refundsOpen !== false ||
                isFundingCompleted !== false
              }
              className="btn btn-primary uppercase"
              onClick={async () => {
                try {
                  await writeContractAsync({ functionName: "execute" });
                } catch (err) {
                  console.error("Error calling execute function", err);
                }
              }}
            >
              Execute
            </button>

            <button
              disabled={!connectedAddress || isMining || (!refundsOpen && !cancelled) || !myContribution}
              className="btn btn-primary uppercase"
              onClick={async () => {
                try {
                  await writeContractAsync({ functionName: cancelled ? "recoverContribution" : "withdraw" });
                } catch (err) {
                  console.error("Error calling withdraw function", err);
                }
              }}
            >
              Withdraw
            </button>
          </div>

          <label className="flex flex-col gap-2">
            Contribution (ETH)
            <input
              className="input input-bordered"
              maxLength={30}
              inputMode="decimal"
              value={amount}
              onChange={e => setAmount(e.target.value.trim())}
              disabled={!active}
            />
          </label>
          <button
            disabled={!connectedAddress || isMining || !active || !validAmount}
            className="btn btn-primary uppercase"
            onClick={async () => {
              try {
                await writeContractAsync({ functionName: "contribute", value: parseEther(amount) });
              } catch (err) {
                console.error("Error calling contribute function", err);
              }
            }}
          >
            Contribute
          </button>
        </div>
      </div>
    </div>
  );
};
