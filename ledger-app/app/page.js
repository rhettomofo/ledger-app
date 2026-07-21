"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/AuthContext";
import { useLedgerData } from "@/lib/useLedgerData";
import Sidebar from "@/components/Sidebar";
import OverviewTab from "@/components/OverviewTab";
import AccountsTab from "@/components/AccountsTab";
import TransactionsTab from "@/components/TransactionsTab";
import BudgetsTab from "@/components/BudgetsTab";
import AccountTab from "@/components/AccountTab";
import ImportTab from "@/components/ImportTab";
import GoalsTab from "@/components/GoalsTab";
import AssetsTab from "@/components/AssetsTab";
import { computeAccountBalance } from "@/lib/constants";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState("overview");

  const data = useLedgerData();

  const totalBalance = data.accounts.reduce((s, a) => s + computeAccountBalance(a, data.transactions), 0);
  const totalAssets = data.assets.reduce((s, a) => s + Number(a.value), 0);
  const totalLiabilities = data.liabilities.reduce((s, l) => s + Number(l.value), 0);
  const netWorth = totalBalance + totalAssets - totalLiabilities;

  useEffect(() => {
    if (!authLoading && !user) router.replace("/login");
  }, [authLoading, user, router]);

  if (authLoading || !user) {
    return <div style={{ padding: 40, fontFamily: "sans-serif" }}>Loading…</div>;
  }

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar tab={tab} setTab={setTab} />
      <main style={{ flex: 1, padding: "28px 32px", maxWidth: 1000 }}>
        {data.error && (
          <div className="card" style={{ background: "var(--stamp-bg)", color: "var(--stamp)", marginBottom: 16, border: "none" }}>
            {data.error}
          </div>
        )}
        {data.loading ? (
          <p>Loading your data…</p>
        ) : (
          <>
            {tab === "overview" && (
              <OverviewTab
                accounts={data.accounts}
                transactions={data.transactions}
                budgets={data.budgets}
                categoryColors={data.categoryColors}
                netWorth={netWorth}
                totalBalance={totalBalance}
              />
            )}
            {tab === "accounts" && (
              <AccountsTab
                accounts={data.accounts}
                transactions={data.transactions}
                onAdd={data.addAccount}
                onUpdate={data.updateAccount}
                onDelete={data.deleteAccount}
              />
            )}
            {tab === "transactions" && (
              <TransactionsTab
                transactions={data.transactions}
                accounts={data.accounts}
                categoryNames={data.categoryNames}
                categoryColors={data.categoryColors}
                onAdd={data.addTransaction}
                onAddTransfer={data.addTransfer}
                onDelete={data.deleteTransaction}
                onUpdateCategory={data.updateTransactionCategory}
                onConvertToTransfer={data.convertTransactionToTransfer}
              />
            )}
            {tab === "budgets" && (
              <BudgetsTab
                transactions={data.transactions}
                budgets={data.budgets}
                categoryNames={data.categoryNames}
                categoryColors={data.categoryColors}
                onSetLimit={data.setBudgetLimit}
              />
            )}
            {tab === "import" && (
              <ImportTab
                transactions={data.transactions}
                accounts={data.accounts}
                categoryNames={data.categoryNames}
                categoryColors={data.categoryColors}
                onImport={data.addTransactions}
                onAddTransfer={data.addTransfer}
              />
            )}
            {tab === "goals" && (
              <GoalsTab
                goals={data.goals}
                onAdd={data.addGoal}
                onContribute={data.contributeToGoal}
                onDelete={data.deleteGoal}
              />
            )}
            {tab === "assets" && (
              <AssetsTab
                assets={data.assets}
                liabilities={data.liabilities}
                totalBalance={totalBalance}
                onAddAsset={data.addAsset}
                onUpdateAsset={data.updateAssetValue}
                onDeleteAsset={data.deleteAsset}
                onAddLiability={data.addLiability}
                onUpdateLiability={data.updateLiabilityValue}
                onDeleteLiability={data.deleteLiability}
              />
            )}
            {tab === "account" && <AccountTab />}
          </>
        )}
      </main>
    </div>
  );
}
