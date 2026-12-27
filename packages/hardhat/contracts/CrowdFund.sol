// SPDX-License-Identifier: MIT
pragma solidity 0.8.20;

import "./FundingRecipient.sol";

contract CrowdFund {
    error NotOpenToWithdraw();
    error WithdrawTransferFailed(address to, uint256 amount);
    error TooEarly(uint256 deadline, uint256 currentTimestamp);
    error AlreadyCompleted();
    error FundingClosed();

    FundingRecipient public immutable fundingRecipient;
    bool public openToWithdraw;
    bool public funded;
    uint256 public immutable deadline;
    uint256 public constant threshold = 1 ether;
    mapping(address => uint256) public balances;

    event Contribution(address indexed contributor, uint256 amount);
    event Withdrawal(address indexed contributor, uint256 amount);
    event Executed(uint256 total, bool funded);

    constructor(address fundingRecipientAddress) {
        fundingRecipient = FundingRecipient(fundingRecipientAddress);
        deadline = block.timestamp + (block.chainid == 11155111 ? 1 days : 30 seconds);
    }

    modifier notCompleted() {
        if (fundingRecipient.completed()) revert AlreadyCompleted();
        _;
    }

    function contribute() public payable notCompleted {
        if (block.timestamp >= deadline || openToWithdraw) revert FundingClosed();
        balances[msg.sender] += msg.value;
        emit Contribution(msg.sender, msg.value);
    }

    receive() external payable {
        contribute();
    }

    function execute() public notCompleted {
        if (block.timestamp < deadline) revert TooEarly(deadline, block.timestamp);
        if (openToWithdraw) revert FundingClosed();

        uint256 total = address(this).balance;
        if (total >= threshold) {
            funded = true;
            fundingRecipient.complete{value: total}();
        } else {
            openToWithdraw = true;
        }
        emit Executed(total, funded);
    }

    function withdraw() public notCompleted {
        if (!openToWithdraw) revert NotOpenToWithdraw();
        _refund();
    }

    // The unchanged recipient also allows complete() calls from third parties.
    // If it closed independently, this campaign still holds the contributions.
    function recoverContribution() external {
        if (!fundingRecipient.completed() || funded) revert NotOpenToWithdraw();
        _refund();
    }

    function _refund() private {
        uint256 amount = balances[msg.sender];
        if (amount == 0) return;

        balances[msg.sender] = 0;
        (bool sent, ) = payable(msg.sender).call{value: amount}("");
        if (!sent) revert WithdrawTransferFailed(msg.sender, amount);
        emit Withdrawal(msg.sender, amount);
    }

    function timeLeft() public view returns (uint256) {
        return block.timestamp < deadline ? deadline - block.timestamp : 0;
    }
}
