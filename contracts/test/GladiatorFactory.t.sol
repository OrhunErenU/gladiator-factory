// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "forge-std/Test.sol";
import "../src/GladiatorFactory.sol";

contract GladiatorFactoryTest is Test {
    GladiatorFactory public factory;

    address public player1;
    address public player2;
    address public player3;
    address public player4;

    uint256 constant ENTRY_FEE = 1 ether;
    bytes32 constant NONCE1 = keccak256("nonce1");
    bytes32 constant NONCE2 = keccak256("nonce2");
    bytes32 constant NONCE3 = keccak256("nonce3");
    bytes32 constant NONCE4 = keccak256("nonce4");

    function setUp() public {
        factory = new GladiatorFactory();
        
        player1 = vm.addr(1);
        player2 = vm.addr(2);
        player3 = vm.addr(3);
        player4 = vm.addr(4);

        vm.deal(player1, 100 ether);
        vm.deal(player2, 100 ether);
        vm.deal(player3, 100 ether);
        vm.deal(player4, 100 ether);
    }

    function makeCommit(uint8 move, bytes32 nonce) internal pure returns (bytes32) {
        return keccak256(abi.encodePacked(move, nonce));
    }

    // ============ Test 1: Create Arena ============
    function testCreateArena() public {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        (
            uint256 id,
            uint256 entryFee,
            uint256 totalPool,
            uint8 maxPlayers,
            uint8 playerCount,
            uint8 currentRound,
            uint8 totalRounds,
            uint256 phaseDeadline,
            GladiatorFactory.Phase phase
        ) = factory.getArenaInfo(arenaId);

        assertEq(id, 0);
        assertEq(entryFee, ENTRY_FEE);
        assertEq(totalPool, 0);
        assertEq(maxPlayers, 2);
        assertEq(playerCount, 0);
        assertEq(currentRound, 0);
        assertEq(totalRounds, 5);
        assertEq(phaseDeadline, 0);
        assertEq(uint8(phase), uint8(GladiatorFactory.Phase.Waiting));
    }

    // ============ Test 2: Enter Arena ============
    function testEnterArena() public {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        vm.prank(player1);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy1"));

        vm.prank(player2);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy2"));

        (,,,, uint8 playerCount,,,, GladiatorFactory.Phase phase) = factory.getArenaInfo(arenaId);

        assertEq(playerCount, 2);
        assertEq(uint8(phase), uint8(GladiatorFactory.Phase.Commit));
    }

    // ============ Test 3: Cooperate-Cooperate ============
    function testCooperateCooperate() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(1, NONCE1);
        bytes32 commit2 = makeCommit(1, NONCE2);

        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.prank(player2);
        factory.commitMove(arenaId, commit2);

        vm.prank(player1);
        factory.revealMove(arenaId, 1, NONCE1);

        vm.prank(player2);
        factory.revealMove(arenaId, 1, NONCE2);

        GladiatorFactory.Gladiator memory g1 = factory.getGladiator(arenaId, player1);
        GladiatorFactory.Gladiator memory g2 = factory.getGladiator(arenaId, player2);

        assertEq(g1.score, 15);
        assertEq(g2.score, 15);
    }

    // ============ Test 4: Cooperate-Defect ============
    function testCooperateDefect() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(1, NONCE1);
        bytes32 commit2 = makeCommit(2, NONCE2);

        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.prank(player2);
        factory.commitMove(arenaId, commit2);

        vm.prank(player1);
        factory.revealMove(arenaId, 1, NONCE1);

        vm.prank(player2);
        factory.revealMove(arenaId, 2, NONCE2);

        GladiatorFactory.Gladiator memory g1 = factory.getGladiator(arenaId, player1);
        GladiatorFactory.Gladiator memory g2 = factory.getGladiator(arenaId, player2);

        assertEq(g1.score, -20);
        assertEq(g2.score, 30);
    }

    // ============ Test 5: Defect-Defect ============
    function testDefectDefect() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(2, NONCE1);
        bytes32 commit2 = makeCommit(2, NONCE2);

        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.prank(player2);
        factory.commitMove(arenaId, commit2);

        vm.prank(player1);
        factory.revealMove(arenaId, 2, NONCE1);

        vm.prank(player2);
        factory.revealMove(arenaId, 2, NONCE2);

        GladiatorFactory.Gladiator memory g1 = factory.getGladiator(arenaId, player1);
        GladiatorFactory.Gladiator memory g2 = factory.getGladiator(arenaId, player2);

        assertEq(g1.score, -10);
        assertEq(g2.score, -10);
    }

    // ============ Test 6: Invalid Reveal ============
    function testInvalidReveal() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(1, NONCE1);
        bytes32 commit2 = makeCommit(1, NONCE2);

        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.prank(player2);
        factory.commitMove(arenaId, commit2);

        vm.prank(player1);
        vm.expectRevert("Invalid reveal");
        factory.revealMove(arenaId, 1, keccak256("wrongnonce"));
    }

    // ============ Test 7: Double Commit ============
    function testDoubleCommit() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(1, NONCE1);

        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.prank(player1);
        vm.expectRevert("Already committed");
        factory.commitMove(arenaId, commit1);
    }

    // ============ Test 8: Wrong Fee ============
    function testWrongFee() public {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        vm.prank(player1);
        vm.expectRevert("Incorrect entry fee");
        factory.enterArena{value: 0.5 ether}(arenaId, keccak256("strategy1"));
    }

    // ============ Test 9: Full Game ============
    function testFullGame() public {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        vm.prank(player1);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy1"));

        vm.prank(player2);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy2"));

        for (uint8 round = 0; round < 5; round++) {
            bytes32 nonce1 = keccak256(abi.encodePacked("nonce1", round));
            bytes32 nonce2 = keccak256(abi.encodePacked("nonce2", round));

            bytes32 commit1 = makeCommit(1, nonce1);
            bytes32 commit2 = makeCommit(2, nonce2);

            vm.prank(player1);
            factory.commitMove(arenaId, commit1);

            vm.prank(player2);
            factory.commitMove(arenaId, commit2);

            vm.prank(player1);
            factory.revealMove(arenaId, 1, nonce1);

            vm.prank(player2);
            factory.revealMove(arenaId, 2, nonce2);
        }

        (,,,,,,,, GladiatorFactory.Phase phase) = factory.getArenaInfo(arenaId);
        assertEq(uint8(phase), uint8(GladiatorFactory.Phase.Finished));

        GladiatorFactory.Gladiator memory g1 = factory.getGladiator(arenaId, player1);
        GladiatorFactory.Gladiator memory g2 = factory.getGladiator(arenaId, player2);
        assertEq(g1.score, -100);
        assertEq(g2.score, 150);

        uint256 balanceBefore = player2.balance;

        vm.prank(player2);
        factory.claimReward(arenaId);

        uint256 balanceAfter = player2.balance;
        assertEq(balanceAfter - balanceBefore, 2 ether);
    }

    // ============ Test 10: Place Bet ============
    function testPlaceBet() public {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        vm.prank(player1);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy1"));

        vm.prank(player2);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy2"));

        // Player3 bets on player2
        vm.prank(player3);
        factory.placeBet{value: 0.5 ether}(arenaId, player2);

        // Play 5 rounds - player2 always wins
        for (uint8 round = 0; round < 5; round++) {
            bytes32 nonce1 = keccak256(abi.encodePacked("nonce1", round));
            bytes32 nonce2 = keccak256(abi.encodePacked("nonce2", round));

            vm.prank(player1);
            factory.commitMove(arenaId, makeCommit(1, nonce1));

            vm.prank(player2);
            factory.commitMove(arenaId, makeCommit(2, nonce2));

            vm.prank(player1);
            factory.revealMove(arenaId, 1, nonce1);

            vm.prank(player2);
            factory.revealMove(arenaId, 2, nonce2);
        }

        uint256 balanceBefore = player3.balance;

        vm.prank(player3);
        factory.claimReward(arenaId);

        uint256 balanceAfter = player3.balance;
        assertEq(balanceAfter - balanceBefore, 0.5 ether);
    }

    // ============ Test 11: Force Settle ============
    function testForceSettle() public {
        uint256 arenaId = _setupTwoPlayerArena();

        bytes32 commit1 = makeCommit(1, NONCE1);
        vm.prank(player1);
        factory.commitMove(arenaId, commit1);

        vm.warp(block.timestamp + 31);

        factory.forceSettle(arenaId);

        GladiatorFactory.Gladiator memory g2 = factory.getGladiator(arenaId, player2);
        assertEq(g2.score, -30 + 15);
    }

    // ============ Helper Functions ============
    function _setupTwoPlayerArena() internal returns (uint256) {
        uint256 arenaId = factory.createArena(ENTRY_FEE, 2, 5);

        vm.prank(player1);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy1"));

        vm.prank(player2);
        factory.enterArena{value: ENTRY_FEE}(arenaId, keccak256("strategy2"));

        return arenaId;
    }
}
