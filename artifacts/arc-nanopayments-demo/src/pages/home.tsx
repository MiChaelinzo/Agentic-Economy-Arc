import React, { useState } from "react";
import { 
  useHealthCheck, 
  useListPaymentProducts, 
  useListTransactions, 
  useGetNanopaymentSummary, 
  useGetEconomics,
  useGetSubmissionPack,
  useCreateAgentLoop,
  useCreateTransaction,
  useCreateDemoRun,
  getListTransactionsQueryKey,
  getGetNanopaymentSummaryQueryKey,
  getGetEconomicsQueryKey,
  getGetSubmissionPackQueryKey
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Activity, Zap, Server, ShieldCheck, Cpu, Play, DollarSign, BarChart3, Clipboard, Download, FileJson, WalletCards } from "lucide-react";
import { format } from "date-fns";

export default function Home() {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const { data: health } = useHealthCheck();
  const { data: products, isLoading: productsLoading } = useListPaymentProducts();
  const { data: transactions, isLoading: transactionsLoading } = useListTransactions();
  const { data: summary, isLoading: summaryLoading } = useGetNanopaymentSummary();
  const { data: economics, isLoading: economicsLoading } = useGetEconomics();
  const { data: submissionPack, isLoading: submissionLoading } = useGetSubmissionPack();
  const [lastLoop, setLastLoop] = useState<{
    loopId: string;
    rounds: number;
    agents: string[];
    totalVolumeUsd: number;
    netMarginUsd: number;
    paymentsPerMinute: number;
    narrative: string;
  } | null>(null);

  const createLoop = useCreateAgentLoop();
  const createTx = useCreateTransaction();
  const createDemo = useCreateDemoRun();

  const invalidateData = () => {
    queryClient.invalidateQueries({ queryKey: getListTransactionsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetNanopaymentSummaryQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetEconomicsQueryKey() });
    queryClient.invalidateQueries({ queryKey: getGetSubmissionPackQueryKey() });
  };

  const handleExecuteAction = (productId: string, productName: string) => {
    createTx.mutate(
      { data: { productId, buyerAgent: "demo-buyer-agent" } },
      {
        onSuccess: () => {
          toast({
            title: "Transaction Settled",
            description: `Successfully executed action: ${productName}`,
          });
          invalidateData();
        },
        onError: (err: any) => {
          toast({
            title: "Transaction Failed",
            description: err?.message || "An error occurred",
            variant: "destructive"
          });
        }
      }
    );
  };

  const handleGenerateDemo = () => {
    createDemo.mutate(
      { data: { count: 50 } },
      {
        onSuccess: (data) => {
          toast({
            title: "Demo Run Complete",
            description: `Generated ${data.createdCount} nanopayments.`,
          });
          invalidateData();
        },
        onError: (err: any) => {
          toast({
            title: "Demo Run Failed",
            description: err?.message || "An error occurred",
            variant: "destructive"
          });
        }
      }
    );
  };

  const handleRunAgentLoop = () => {
    createLoop.mutate(
      { data: { rounds: 24 } },
      {
        onSuccess: (data) => {
          setLastLoop(data);
          toast({
            title: "Agent Loop Settled",
            description: `${data.rounds} autonomous payments cleared at ${data.paymentsPerMinute}/min.`,
          });
          invalidateData();
        },
        onError: (err: any) => {
          toast({
            title: "Agent Loop Failed",
            description: err?.message || "An error occurred",
            variant: "destructive"
          });
        }
      }
    );
  };

  const formatUsd = (val: number | undefined) => {
    if (val === undefined) return "$0.00";
    if (val < 0.01) return `$${val.toFixed(4)}`;
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(val);
  };

  const buildSubmissionJson = () => {
    return JSON.stringify(
      {
        ...submissionPack,
        metrics: summary,
        economics,
        latestSettlementSample: transactions?.slice(0, 10)
      },
      null,
      2
    );
  };

  const handleCopySubmission = async () => {
    if (!submissionPack) return;
    await navigator.clipboard.writeText(buildSubmissionJson());
    toast({
      title: "Submission Pack Copied",
      description: "Copied judge-ready proof JSON to your clipboard.",
    });
  };

  const handleDownloadSubmission = () => {
    if (!submissionPack) return;
    const blob = new Blob([buildSubmissionJson()], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "arc-nanopayments-submission-pack.json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="min-h-screen bg-background text-foreground p-4 md:p-8 font-sans">
      <div className="max-w-7xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-border pb-6">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <Zap className="text-primary h-8 w-8" />
              Arc Nanopayments Demo
            </h1>
            <p className="text-muted-foreground mt-2 max-w-2xl">
              Live settlement command center proving sub-cent USDC payment economics. 
              Built for API founders and agent builders to validate per-action commerce.
            </p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm bg-secondary/50 px-3 py-1.5 rounded-full border border-border">
              <Activity className={`h-4 w-4 ${health?.status === 'ok' ? 'text-green-500' : 'text-red-500'}`} />
              <span className="font-medium">System: {health?.status === 'ok' ? 'Online' : 'Offline'}</span>
            </div>
            <Button onClick={handleGenerateDemo} disabled={createDemo.isPending} className="bg-primary text-primary-foreground hover:bg-primary/90">
              {createDemo.isPending ? <Activity className="h-4 w-4 animate-spin mr-2" /> : <Play className="h-4 w-4 mr-2" />}
              Run Demo Workload
            </Button>
            <Button onClick={handleRunAgentLoop} disabled={createLoop.isPending} variant="outline" className="border-green-500/40 text-green-300">
              {createLoop.isPending ? <Activity className="h-4 w-4 animate-spin mr-2" /> : <Zap className="h-4 w-4 mr-2" />}
              Run Agent Loop
            </Button>
            <Button onClick={handleDownloadSubmission} disabled={!submissionPack} variant="outline" className="border-primary/40">
              <Download className="h-4 w-4 mr-2" />
              Export Proof
            </Button>
          </div>
        </div>

        <Card className="border-green-500/30 bg-gradient-to-r from-green-500/10 via-primary/5 to-transparent">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Zap className="h-5 w-5 text-green-400" />
              Autonomous Agent Payment Loop
            </CardTitle>
            <CardDescription>
              A one-click machine-to-machine commerce simulation where agents buy, sell, verify, and settle independently.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <div className="text-xs text-muted-foreground mb-1">Latest Loop</div>
                <div className="font-mono text-lg">{lastLoop?.loopId ?? "not run yet"}</div>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <div className="text-xs text-muted-foreground mb-1">Autonomous Payments</div>
                <div className="font-mono text-lg">{lastLoop?.rounds ?? 24}</div>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <div className="text-xs text-muted-foreground mb-1">Loop Velocity</div>
                <div className="font-mono text-lg text-primary">{lastLoop ? `${lastLoop.paymentsPerMinute}/min` : "ready"}</div>
              </div>
              <div className="rounded-lg border border-border bg-background/50 p-4">
                <div className="text-xs text-muted-foreground mb-1">Net Loop Margin</div>
                <div className="font-mono text-lg text-green-400">{lastLoop ? formatUsd(lastLoop.netMarginUsd) : "$0.00"}</div>
              </div>
            </div>
            <div className="mt-4 flex flex-col lg:flex-row gap-4 items-start lg:items-center justify-between">
              <p className="text-sm text-muted-foreground max-w-3xl">
                {lastLoop?.narrative ?? "Run the loop to generate a fresh burst of autonomous agent-to-agent settlement events and push them into the live feed."}
              </p>
              <Button onClick={handleRunAgentLoop} disabled={createLoop.isPending} className="bg-green-500 text-black hover:bg-green-400">
                {createLoop.isPending ? <Activity className="h-4 w-4 animate-spin mr-2" /> : <Play className="h-4 w-4 mr-2" />}
                Settle 24 Agent Payments
              </Button>
            </div>
            {lastLoop?.agents && (
              <div className="mt-4 flex flex-wrap gap-2">
                {lastLoop.agents.map((agent) => (
                  <Badge key={agent} variant="outline" className="border-green-500/30 bg-green-500/10 text-green-300">
                    {agent}
                  </Badge>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Top Summary Metrics */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="bg-card border-card-border">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2 text-muted-foreground"><Activity className="h-4 w-4"/> Total Transactions</CardDescription>
              <CardTitle className="text-3xl font-mono">
                {summaryLoading ? <Skeleton className="h-8 w-24" /> : summary?.totalTransactions.toLocaleString()}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-card border-card-border">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2 text-muted-foreground"><DollarSign className="h-4 w-4"/> Total Volume</CardDescription>
              <CardTitle className="text-3xl font-mono text-primary">
                {summaryLoading ? <Skeleton className="h-8 w-32" /> : formatUsd(summary?.totalVolumeUsd)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-card border-card-border">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2 text-muted-foreground"><BarChart3 className="h-4 w-4"/> Total Margin</CardDescription>
              <CardTitle className="text-3xl font-mono text-green-400">
                {summaryLoading ? <Skeleton className="h-8 w-32" /> : formatUsd(summary?.totalMarginUsd)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card className="bg-card border-card-border">
            <CardHeader className="pb-2">
              <CardDescription className="flex items-center gap-2 text-muted-foreground"><Cpu className="h-4 w-4"/> Avg Price</CardDescription>
              <CardTitle className="text-3xl font-mono">
                {summaryLoading ? <Skeleton className="h-8 w-24" /> : formatUsd(summary?.averagePriceUsd)}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Left Column: Products */}
          <div className="lg:col-span-1 space-y-6">
            <h2 className="text-xl font-semibold flex items-center gap-2 border-b border-border pb-2">
              <Server className="h-5 w-5 text-primary" /> Available Products
            </h2>
            <div className="space-y-4">
              {productsLoading ? (
                Array(3).fill(0).map((_, i) => <Skeleton key={i} className="h-32 w-full" />)
              ) : (
                products?.map(p => (
                  <Card key={p.id} className="border-card-border hover:border-primary/50 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <CardTitle className="text-lg">{p.name}</CardTitle>
                        <Badge variant="outline" className="font-mono text-primary border-primary/30 bg-primary/5">
                          {formatUsd(p.priceUsd)}/{p.unit}
                        </Badge>
                      </div>
                      <CardDescription className="text-sm">{p.description}</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <div className="flex justify-between items-center text-xs text-muted-foreground mb-4">
                        <span>Cost: {formatUsd(p.providerCostUsd)}</span>
                        <span>Margin: {((p.priceUsd - p.providerCostUsd)/p.priceUsd*100).toFixed(0)}%</span>
                      </div>
                      <Button 
                        onClick={() => handleExecuteAction(p.id, p.name)} 
                        disabled={createTx.isPending}
                        className="w-full bg-secondary hover:bg-secondary/80 text-secondary-foreground border border-border"
                        variant="outline"
                      >
                        Execute Action
                      </Button>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </div>

          {/* Right Column: Economics & Feed */}
          <div className="lg:col-span-2 space-y-8">
            
            {/* Economics Report */}
            <Card className="border-card-border bg-gradient-to-br from-card to-secondary/20">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <ShieldCheck className="h-5 w-5 text-primary" /> 
                  Economics Report: {economicsLoading ? "Loading..." : economics?.model}
                </CardTitle>
                <CardDescription>
                  Comparing traditional gas settlement vs Arc Nanopayments
                </CardDescription>
              </CardHeader>
              <CardContent>
                {economicsLoading ? (
                  <Skeleton className="h-40 w-full" />
                ) : (
                  <div className="space-y-6">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="bg-background/50 p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">Traditional Gas</div>
                        <div className="text-lg font-mono text-red-400">{formatUsd(economics?.traditionalGasCostUsd)}</div>
                      </div>
                      <div className="bg-background/50 p-3 rounded-lg border border-border border-l-primary/50">
                        <div className="text-xs text-muted-foreground mb-1">Arc Gas</div>
                        <div className="text-lg font-mono text-primary">{formatUsd(economics?.nanopaymentGasCostUsd)}</div>
                      </div>
                      <div className="bg-background/50 p-3 rounded-lg border border-border">
                        <div className="text-xs text-muted-foreground mb-1">Trad. Margin</div>
                        <div className="text-lg font-mono">{formatUsd(economics?.averageMarginWithTraditionalGasUsd)}</div>
                      </div>
                      <div className="bg-background/50 p-3 rounded-lg border border-border border-l-green-500/50">
                        <div className="text-xs text-muted-foreground mb-1">Arc Margin</div>
                        <div className="text-lg font-mono text-green-400">{formatUsd(economics?.averageMarginWithNanopaymentsUsd)}</div>
                      </div>
                    </div>
                    <div className="text-sm bg-secondary/30 p-4 rounded-md border border-border">
                      <p className="mb-2 text-muted-foreground">{economics?.explanation}</p>
                      {economics?.submissionFeedback && economics.submissionFeedback.length > 0 && (
                        <div className="mt-4 space-y-2">
                          <h4 className="font-semibold text-foreground flex items-center gap-2">
                            <ShieldCheck className="h-4 w-4 text-primary" />
                            Submission Feedback
                          </h4>
                          <ul className="list-disc list-inside pl-4 space-y-1 text-muted-foreground">
                            {economics.submissionFeedback.map((feedback, idx) => (
                              <li key={idx}>{feedback}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="border-primary/30 bg-primary/5">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileJson className="h-5 w-5 text-primary" />
                  Hackathon Submission Pack
                </CardTitle>
                <CardDescription>
                  Judge-ready proof that connects track alignment, transaction frequency, Circle/x402 readiness, and margin evidence.
                </CardDescription>
              </CardHeader>
              <CardContent>
                {submissionLoading ? (
                  <Skeleton className="h-36 w-full" />
                ) : (
                  <div className="space-y-5">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {submissionPack?.proofChecklist.map((item) => (
                        <div key={item.label} className="rounded-lg border border-border bg-background/50 p-3">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium text-sm">{item.label}</span>
                            <Badge variant="outline" className={item.status === "pass" ? "text-green-400 border-green-500/30 bg-green-500/10" : "text-yellow-300 border-yellow-500/30 bg-yellow-500/10"}>
                              {item.status}
                            </Badge>
                          </div>
                          <p className="text-xs text-muted-foreground mt-2">{item.evidence}</p>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-lg border border-border bg-background/50 p-4">
                      <h4 className="font-semibold flex items-center gap-2 mb-2">
                        <WalletCards className="h-4 w-4 text-primary" />
                        Integration Plan
                      </h4>
                      <ul className="list-disc list-inside space-y-1 text-sm text-muted-foreground">
                        {submissionPack?.integrationPlan.map((step) => (
                          <li key={step}>{step}</li>
                        ))}
                      </ul>
                    </div>
                    <div className="flex flex-col sm:flex-row gap-3">
                      <Button onClick={handleCopySubmission} disabled={!submissionPack} className="bg-primary text-primary-foreground hover:bg-primary/90">
                        <Clipboard className="h-4 w-4 mr-2" />
                        Copy Proof JSON
                      </Button>
                      <Button onClick={handleDownloadSubmission} disabled={!submissionPack} variant="outline">
                        <Download className="h-4 w-4 mr-2" />
                        Download JSON
                      </Button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Settlement Feed */}
            <div>
              <h2 className="text-xl font-semibold flex items-center gap-2 border-b border-border pb-2 mb-4">
                <Activity className="h-5 w-5 text-primary" /> Live Settlement Feed
              </h2>
              <Card className="border-card-border overflow-hidden">
                <ScrollArea className="h-[400px]">
                  <Table>
                    <TableHeader className="bg-secondary/50 sticky top-0 z-10">
                      <TableRow className="border-border">
                        <TableHead>Time</TableHead>
                        <TableHead>Product</TableHead>
                        <TableHead>Rail</TableHead>
                        <TableHead>Hash</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                        <TableHead className="text-right">Margin</TableHead>
                        <TableHead>Status</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {transactionsLoading ? (
                        Array(5).fill(0).map((_, i) => (
                          <TableRow key={i}>
                            <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-16 ml-auto" /></TableCell>
                            <TableCell><Skeleton className="h-4 w-16" /></TableCell>
                          </TableRow>
                        ))
                      ) : transactions?.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                            No transactions yet. Run the demo workload or execute an action.
                          </TableCell>
                        </TableRow>
                      ) : (
                        transactions?.slice(0, 50).map((tx) => (
                          <TableRow key={tx.id} className="border-border hover:bg-secondary/20">
                            <TableCell className="text-xs text-muted-foreground">
                              {format(new Date(tx.createdAt), 'HH:mm:ss.SSS')}
                            </TableCell>
                            <TableCell className="font-medium">{tx.productName}</TableCell>
                            <TableCell className="text-xs text-muted-foreground">{tx.paymentStandard}</TableCell>
                            <TableCell className="text-xs font-mono text-muted-foreground">{tx.txHash.substring(0,10)}...</TableCell>
                            <TableCell className="text-right font-mono text-primary">{formatUsd(tx.amountUsd)}</TableCell>
                            <TableCell className="text-right font-mono text-green-400">{formatUsd(tx.marginUsd)}</TableCell>
                            <TableCell>
                              <Badge variant="outline" className="bg-green-500/10 text-green-500 border-green-500/20 text-[10px] uppercase tracking-wider">
                                {tx.status}
                              </Badge>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </ScrollArea>
              </Card>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
