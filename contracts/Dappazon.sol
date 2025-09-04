// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.9;

contract Dappazon {
  event List(string name, uint256 cost, uint256 quantity);
  event Buy(address buyer, uint256 orderId, uint256 itemId);

  struct Item{
    uint256 id;
    string name;
    string category;
    string image;
    uint256 cost;
    uint256 rating;
    uint256 stock;
    string description;
  }

  struct Order{
    uint256 time;
    Item item;
  }

  address public owner;
  mapping(uint256 => Item) public items;
  mapping(address => uint256) public orderCount;
  mapping(address => mapping(uint256 => Order)) public orders;

  constructor()
  {
    owner = msg.sender;
  }

  modifier onlyOwner()
  {
    require(msg.sender == owner, "Only Owner Can List a Product");
    _;
  }

  // List Products
  function list(
    uint256 _id,
    string memory _name,
    string memory _category,
    string memory _image,
    uint256  _cost,
    uint256 _rating,
    uint256 _stock,
    string memory _description
    ) public onlyOwner
  {
    // Construct Item Struct
    Item memory item = Item(
      _id, _name, _category, _image, _cost, _rating, _stock, _description
    );

    // Save Item Struct to Blockchain
    items[_id] = item;

    // Emit an Event
    emit List(_name, _cost, _stock);  
  }

  // Buy Products
  function buy(uint256 _id) public payable
  {
    // Fetch Item
    Item memory item = items[_id];

    // Checks
    require(msg.value >= item.cost,
      "Not Enough ETH sent to purchase this Item");  // Ensures Buyer Sends Enough Funds
    
    require(item.stock > 0, "Item is Out of Stock"); // Ensures Item is in Stock

    // Create an Order
    Order memory order = Order(block.timestamp, item);

    // Add Order for user
    orderCount[msg.sender]++;
    orders[msg.sender][orderCount[msg.sender]] = order;

    // Subtract Stock
    items[_id].stock = item.stock - 1;

    // Emit Event
    emit Buy(msg.sender, orderCount[msg.sender], item.id);
  }

  function withdraw() public onlyOwner
  {
    (bool success, ) = owner.call{value: address(this).balance}("");
    require(success);
  }
}