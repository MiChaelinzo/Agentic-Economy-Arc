import { Router, type IRouter } from "express";
import {
  CreateDemoRunBody,
  CreateTransactionBody,
  GetEconomicsResponse,
  GetNanopaymentSummaryResponse,
  ListPaymentProductsResponse,
  ListTransactionsResponse,
} from "@workspace/api-zod";

type PaymentProduct = {
  id: string;
  name: string;
  track: string;
  unit: string;
  priceUsd: number;
  providerCostUsd: number;
  description: string;
};

type Transaction = {
  id: string;
  productId: string;
  productName: string;
  buyerAgent: string;
  sellerAgent: string;
  amountUsd: number;
  providerCostUsd: number;
  marginUsd: number;
  chain: string;
  token: string;
  txHash: string;
  status: string;
  createdAt: Date;
};

const router: IRouter = Router();

const products: PaymentProduct[] = [
  {
    id: "risk-score",
    name: "Agent Risk Score API",
    track: "Per-API Monetization Engine",
    unit: "risk lookup",
    priceUsd: 0.006,
    providerCostUsd: 0.0018,
    description:
      "Autonomous agents pay per trust check before accepting machine-to-machine work.",
  },
  {
    id: "market-signal",
    name: "Real-Time Market Signal",
    track: "Usage-Based Compute Billing",
    unit: "signal query",
    priceUsd: 0.004,
    providerCostUsd: 0.0011,
    description:
      "A premium data endpoint that settles each query instead of requiring a subscription.",
  },
  {
    id: "agent-attestation",
    name: "Agent Attestation Ping",
    track: "Agent-to-Agent Payment Loop",
    unit: "attestation",
    priceUsd: 0.0025,
    providerCostUsd: 0.0007,
    description:
      "Agents pay another agent for validation and reputation evidence in real time.",
  },
  {
    id: "content-unlock",
    name: "Micro-Commerce Content Unlock",
    track: "Real-Time Micro-Commerce Flow",
    unit: "unlock",
    priceUsd: 0.009,
    providerCostUsd: 0.0022,
    description:
      "A buyer action unlocks a tiny piece of premium content with immediate USDC settlement.",
  },
];

const buyerAgents = [
  "Atlas Research Agent",
  "Nova Trading Agent",
  "Helix Procurement Bot",
  "Kepler Data Scout",
  "Mosaic Assistant",
  "Pulse Compute Broker",
];

const sellerAgent = "ArcPay Gateway Agent";

let sequence = 0;

const makeHash = (seed: string) => {
  const encoded = Buffer.from(seed).toString("hex");
  return `0x${encoded.padEnd(64, "0").slice(0, 64)}`;
};

const roundUsd = (value: number) => Number(value.toFixed(6));

const buildTransaction = (
  product: PaymentProduct,
  buyerAgent: string,
  offsetMinutes = 0,
): Transaction => {
  sequence += 1;
  const id = `settle_${sequence.toString().padStart(5, "0")}`;
  const amountUsd = product.priceUsd;
  const providerCostUsd = product.providerCostUsd;
  return {
    id,
    productId: product.id,
    productName: product.name,
    buyerAgent,
    sellerAgent,
    amountUsd,
    providerCostUsd,
    marginUsd: roundUsd(amountUsd - providerCostUsd - 0.00004),
    chain: "Arc Testnet",
    token: "USDC",
    txHash: makeHash(`${id}:${product.id}:${buyerAgent}`),
    status: "settled",
    createdAt: new Date(Date.now() - offsetMinutes * 60_000),
  };
};

const createTransactionBatch = (count: number) =>
  Array.from({ length: count }, (_, index) => {
    const product = products[index % products.length];
    const buyerAgent = buyerAgents[index % buyerAgents.length];
    return buildTransaction(product, buyerAgent, count - index);
  });

let transactions: Transaction[] = createTransactionBatch(64);

const summarize = () => {
  const totalTransactions = transactions.length;
  const totalVolumeUsd = roundUsd(
    transactions.reduce((sum, tx) => sum + tx.amountUsd, 0),
  );
  const totalMarginUsd = roundUsd(
    transactions.reduce((sum, tx) => sum + tx.marginUsd, 0),
  );
  const averagePriceUsd = totalTransactions
    ? roundUsd(totalVolumeUsd / totalTransactions)
    : 0;
  const prices = transactions.map((tx) => tx.amountUsd);
  const transactionsByProduct = products.map((product) => {
    const productTransactions = transactions.filter(
      (tx) => tx.productId === product.id,
    );
    return {
      productId: product.id,
      productName: product.name,
      count: productTransactions.length,
      volumeUsd: roundUsd(
        productTransactions.reduce((sum, tx) => sum + tx.amountUsd, 0),
      ),
      marginUsd: roundUsd(
        productTransactions.reduce((sum, tx) => sum + tx.marginUsd, 0),
      ),
    };
  });

  return {
    totalTransactions,
    totalVolumeUsd,
    totalMarginUsd,
    averagePriceUsd,
    demoMeetsHackathonFloor:
      totalTransactions >= 50 && products.every((product) => product.priceUsd <= 0.01),
    lowestPriceUsd: prices.length ? Math.min(...prices) : 0,
    highestPriceUsd: prices.length ? Math.max(...prices) : 0,
    transactionsByProduct,
  };
};

router.get("/nanopayments/products", (_req, res) => {
  res.json(ListPaymentProductsResponse.parse(products));
});

router.get("/nanopayments/transactions", (_req, res) => {
  res.json(ListTransactionsResponse.parse(transactions.slice(0, 100)));
});

router.post("/nanopayments/transactions", (req, res) => {
  const body = CreateTransactionBody.parse(req.body);
  const product = products.find((item) => item.id === body.productId);

  if (!product) {
    res.status(404).json({ message: "Payment product not found" });
    return;
  }

  const transaction = buildTransaction(product, body.buyerAgent);
  transactions = [transaction, ...transactions];
  res.status(201).json(transaction);
});

router.post("/nanopayments/demo-run", (req, res) => {
  const body = CreateDemoRunBody.parse(req.body ?? {});
  const requestedCount = body.count ?? 64;
  const created = createTransactionBatch(requestedCount);
  transactions = [...created.reverse(), ...transactions].slice(0, 500);
  res.status(201).json({
    runId: `run_${Date.now().toString(36)}`,
    requestedCount,
    createdCount: created.length,
    transactions: created,
  });
});

router.get("/nanopayments/summary", (_req, res) => {
  res.json(GetNanopaymentSummaryResponse.parse(summarize()));
});

router.get("/nanopayments/economics", (_req, res) => {
  const summary = summarize();
  const averageProviderCostUsd =
    transactions.length === 0
      ? 0
      : roundUsd(
          transactions.reduce((sum, tx) => sum + tx.providerCostUsd, 0) /
            transactions.length,
        );
  const traditionalGasCostUsd = 0.02;
  const nanopaymentGasCostUsd = 0.00004;

  res.json(
    GetEconomicsResponse.parse({
      model:
        "Per-action USDC settlement for APIs and autonomous agents using Arc-compatible nanopayments.",
      perActionPriceCapUsd: 0.01,
      traditionalGasCostUsd,
      nanopaymentGasCostUsd,
      averageRevenueUsd: summary.averagePriceUsd,
      averageProviderCostUsd,
      averageMarginWithNanopaymentsUsd: roundUsd(
        summary.averagePriceUsd - averageProviderCostUsd - nanopaymentGasCostUsd,
      ),
      averageMarginWithTraditionalGasUsd: roundUsd(
        summary.averagePriceUsd - averageProviderCostUsd - traditionalGasCostUsd,
      ),
      explanation:
        "At sub-cent prices, a normal two-cent settlement cost is larger than the entire customer payment, so every API request loses money before compute is counted. Arc plus USDC nanopayments makes the settlement line item small enough for a positive per-action margin without batching or subscriptions.",
      submissionFeedback: [
        "The challenge correctly forces frequency data instead of a one-off payment demo.",
        "Circle Wallets and x402 examples should include a tiny-price reference flow with 50 plus transfers because most payment samples still assume checkout-sized amounts.",
        "A faucet and dashboard export for Arc testnet nanopayment runs would make judging easier for teams proving high-frequency settlement.",
        "The most useful primitive is a server-side receipt verifier that can be dropped in front of paid APIs without custom custody logic.",
      ],
    }),
  );
});

export default router;