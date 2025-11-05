const connectBtn = document.getElementById("connectBtn");
const mintBtn = document.getElementById("mintBtn");
const statusEl = document.getElementById("status");
const totalSupplyEl = document.getElementById("totalSupply");

let sdk;
let contract;
let userAddress;

// ApeChain Contract Ünvanı (deploy etdiyin ünvanı buraya əlavə et)
const CONTRACT_ADDRESS = "SENIN_APECHAIN_CONTRACT_ADDRESS";

// WalletConnect Project ID
const WALLETCONNECT_PROJECT_ID = "8c55ef066ff6819ea29291fc52fa87ef";

// ApeChain RPC
const APECHAIN_RPC = "https://rpc.apechain.com";

// Connect wallet (Desktop + Mobile)
async function connectWallet() {
  try {
    sdk = new thirdweb.ThirdwebSDK(APCHAIN_RPC);

    let wallet;
    if(window.innerWidth > 768){
      // Desktop: injected wallet
      wallet = await sdk.wallet.connect("injected");
    } else {
      // Mobile: WalletConnect
      wallet = await sdk.wallet.connect("walletconnect", {
        projectId: WALLETCONNECT_PROJECT_ID
      });
    }

    userAddress = wallet.address;

    // Düyməni gizlət, ünvanı göstər
    connectBtn.style.display = "none";
    statusEl.textContent = `Connected: ${userAddress.substring(0,6)}...${userAddress.slice(-4)}`;

    contract = await sdk.getContract(CONTRACT_ADDRESS);
    await updateTotalSupply();

  } catch(err) {
    console.error(err);
    statusEl.textContent = "Connecting failed";
  }
}

// Mint NFT(s) (ERC721A compatible)
async function mintNFT() {
  if (!contract) {
    alert("Connect your wallet first!");
    return;
  }

  try {
    mintBtn.disabled = true;
    statusEl.textContent = "Minting NFT(s)...";

    const maxPerWallet = await contract.erc721.maxPerWallet?.() || 1;
    const balance = await contract.erc721.balanceOf(userAddress);
    const totalSupply = await contract.erc721.totalSupply();
    const maxSupply = await contract.erc721.totalCount?.() || 0;

    const availableToMint = Math.min(maxPerWallet - balance, maxSupply - totalSupply);
    if (availableToMint <= 0) {
      statusEl.textContent = "You cannot mint more NFTs";
      mintBtn.disabled = false;
      return;
    }

    const tx = await contract.erc721.mint({ to: userAddress, quantity: availableToMint });
    await tx.wait?.();

    statusEl.textContent = `Successfully minted ${availableToMint} NFT(s)!`;
    mintBtn.disabled = false;
    await updateTotalSupply();

  } catch(err) {
    console.error(err);
    statusEl.textContent = "Mint failed";
    mintBtn.disabled = false;
  }
}

// Update total minted / max supply
async function updateTotalSupply() {
  if (!contract) return;
  try {
    const total = await contract.erc721.totalSupply();
    const max = await contract.erc721.totalCount?.() || "?";
    totalSupplyEl.textContent = `${total} / ${max} minted`;
  } catch(err) {
    console.error(err);
    totalSupplyEl.textContent = "Supply info not available";
  }
}

// Event listeners
connectBtn.addEventListener("click", connectWallet);
mintBtn.addEventListener("click", mintNFT);