// SPDX-License-Identifier: MIT
pragma solidity 0.8.19;

import "forge-std/Script.sol";
import "../src/GladiatorFactory.sol";

contract DeployScript is Script {
    function run() external {
        vm.startBroadcast();
        
        GladiatorFactory factory = new GladiatorFactory();
        
        vm.stopBroadcast();
        
        console.log("GladiatorFactory deployed at:", address(factory));
    }
}
