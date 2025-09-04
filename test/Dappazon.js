const { expect } = require("chai");
const { ethers } = require("hardhat");

const tokens = (n) => {
  return ethers.utils.parseUnits(n.toString(), "ether");
};

const ID = 1;
  const NAME = "Shoes";
  const CATEGORY = "clothing";
  const IMAGE = "https://ipfs.io/ipfs/QmTYEboq8raiBs7GTUg2yLXB3PMz6HuBNgNfSZBx5Msztg/shoes.jpg";
  const COST = tokens(0.1);
  const RATING = 4;
  const STOCK = 5;
  const DESCRIPTION = "Lorem Ipsum itcet";

describe("Dappazon", () => {
  let dappazon;
  let deployerAccount, buyerAccount;

  beforeEach(async () => {
    [deployerAccount, buyerAccount] = await ethers.getSigners();

    const Dappazon = await ethers.getContractFactory("Dappazon");
    dappazon = await Dappazon.connect(deployerAccount).deploy();
  });

  describe("Deployment Setup", () => {
    it("Sets the owner", async () => {
      expect(await dappazon.owner()).to.be.equal(deployerAccount.address);
    });
  });

  describe("Listing", () => 
  {
    let transaction;

    beforeEach(async () => {
      transaction = await dappazon.connect(deployerAccount).list(
        ID,
        NAME,
        CATEGORY,
        IMAGE,
        COST, RATING, STOCK,
        DESCRIPTION,
      );

      await transaction.wait();
    });

    it("Returns the Item Attributes", async() => {
      const item = await dappazon.items(1);

      expect(item.id).to.equal(ID);
      expect(item.name).to.equal(NAME);
      expect(item.category).to.equal(CATEGORY);
      expect(item.image).to.equal(IMAGE);
      expect(item.cost).to.equal(COST);
      expect(item.rating).to.equal(RATING);
      expect(item.stock).to.equal(STOCK);
      expect(item.description).to.be.equal(DESCRIPTION);
    });

    it("Emits List Event", async() => {
      expect(transaction).to.emit(dappazon, "List");
    });

    it("Throws Error when List is called by another account",
      async() => {
      await expect(dappazon.connect(buyerAccount).list(
        ID,
        NAME,
        CATEGORY,
        IMAGE,
        COST, RATING, STOCK,
        DESCRIPTION,
      )).to.be.revertedWith("Only Owner Can List a Product");
    });
  });

  describe("Buying", ()  => {
    let transaction;

    beforeEach(async() => {
      transaction = await dappazon.connect(deployerAccount).list(
        ID,
        NAME,
        CATEGORY,
        IMAGE,
        COST, RATING, STOCK,
        DESCRIPTION,
      );
      await transaction.wait();

      transaction = await dappazon.connect(buyerAccount).buy(ID, {value: COST});
      await transaction.wait();
    });
    
    it("Updates Buyer's Order Count", async() => {
      const result = await dappazon.orderCount(buyerAccount.address);
      expect(result).to.be.equal(1);
    });
    
    it("Adds the Order", async() => {
      const order = await dappazon.orders(buyerAccount.address, 1);
      
      expect(order.time).to.be.greaterThan(0);
      expect(order.item.name).to.be.equal(NAME);
    });

    it("Updates the contract balance", async() => {
      const result = await ethers.provider.getBalance(dappazon.address);
      expect(result).to.equal(COST);
    });

    it("Emits Buy Event", async() => {
      expect(transaction).to.emit(dappazon, "Buy");
    });
  });

  describe("Withdrawal", () => {
    let balanceBefore;

    beforeEach(async() => {
      // List an Item
      let transaction = await dappazon.connect(deployerAccount).list(
        ID, NAME, CATEGORY, IMAGE, COST, RATING, STOCK, DESCRIPTION,
      );
      await transaction.wait();

      // Buy an Item
      transaction = await dappazon.connect(buyerAccount).buy(ID, {value: COST});
      await transaction.wait();

      // Get Deployers' balance before
      balanceBefore = await ethers.provider.getBalance(deployerAccount.address);

      // Withdraw
      transaction = await dappazon.connect(deployerAccount).withdraw();
      await transaction.wait();
    });

    it("Updates Deployers' Balance", async() => {
      const balanceAfter = await ethers.provider.getBalance(deployerAccount.address);
      expect(balanceAfter).to.be.greaterThan(balanceBefore);
    });

    it("Updates Contracts' Balance", async() => {
      const result = await ethers.provider.getBalance(dappazon.address);
      expect(result).to.be.equal(0);
    });
  });
});
