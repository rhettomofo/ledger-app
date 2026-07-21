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
import { computeAccountBalance, CASH_LIKE_ACCOUNT_TYPES, DEBT_LIKE_ACCOUNT_TYPES } from "@/lib/constants";

export default function DashboardPage() {
  const router = useRouter();
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState("overview");

  const data = useLedgerData();

  // "Total balance" = every account's raw balance added together (a plain
  // cash-flow view). "Net worth" is the more complete picture: checking/
  // savings/cash accounts and credit card debt feed in automatically,
  // combined with whatever assets/liabilities were added by hand.
  const totalBalance = data.accounts.reduce((s, a) => s + computeAccountBalance(a, data.transactions), 0);

  const syncedAssetsTotal = data.accounts
    .filter((a) => CASH_LIKE_ACCOUNT_TYPES.includes(a.type))
    .reduce((s, a) => s + computeAccountBalance(a, data.transactions), 0);
  const syncedLiabilitiesTotal = data.accounts
    .filter((a) => DEBT_LIKE_ACCOUNT_TYPES.includes(a.type))
    .reduce((s, a) => s + Math.max(0, -computeAccountBalance(a, data.transactions)), 0);

  const totalAssets = syncedAssetsTotal + data.assets.reduce((s, a) => s + Number(a.value), 0);
  const totalLiabilities = syncedLiabilitiesTotal + data.liabilities.reduce((s, l) => s + Number(l.value), 0);
  const netWorth = totalAssets - totalLiabilities;

  // Lets Overview's "click a month" bar chart jump straight to Transactions
  // pre-filtered to that month. Cleared once Transactions has read it, so a
  // normal nav-click into Transactions afterward isn't stuck on an old filter.
  const [monthJump, setMonthJump] = useState(null);
  const goToMonth = (mk, opts = {}) => {
    const [y, m] = mk.split("-").map(Number);
    const toISO = (d) => d.toISOString().slice(0, 10);
    setMonthJump({ from: toISO(new Date(y, m - 1, 1)), to: toISO(new Date(y, m, 0)), category: opts.category || null, type: opts.type || null });
    setTab("transactions");
  };

  // Lets a specific list of transactions (e.g. "everything that matched
  // this vendor") be shown directly on Transactions, overriding whatever
  // other filters are set, so you can see exactly what a bulk action
  // would affect before applying it.
  const [idFilter, setIdFilter] = useState(null);
  const goToTransactionIds = (ids, label) => {
    setIdFilter({ ids, label });
    setTab("transactions");
  };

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
        {!data.initialized ? (
          <p>Loading your data…</p>
        ) : (
          <>
            {tab === "overview" && (
              <OverviewTab
                transactions={data.transactions}
                budgets={data.budgets}
                categoryColors={data.categoryColors}
                netWorth={netWorth}
                totalBalance={totalBalance}
                onNavigate={setTab}
                onSelectMonth={goToMonth}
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
                onLinkTransfer={data.linkExistingTransfer}
                onBulkUpdateCategory={data.bulkUpdateCategory}
                settings={data.settings}
                onAddCategory={data.addCategory}
                monthJump={monthJump}
                onMonthJumpConsumed={() => setMonthJump(null)}
                idFilter={idFilter}
                onIdFilterConsumed={() => setIdFilter(null)}
                onShowMatches={goToTransactionIds}
              />
            )}
            {tab === "budgets" && (
              <BudgetsTab
                transactions={data.transactions}
                budgets={data.budgets}
                categoryNames={data.categoryNames}
                categoryColors={data.categoryColors}
                categories={data.categories}
                onSetLimit={data.setBudgetLimit}
                onSelectMonthCategory={goToMonth}
                onAddCategory={data.addCategory}
                onUpdateCategoryColor={data.updateCategoryColor}
                onRenameCategory={data.renameCategory}
              />
            )}
            {tab === "import" && (
              <ImportTab
                transactions={data.transactions}
                accounts={data.accounts}
                categoryNames={data.categoryNames}
                categoryColors={data.categoryColors}
                onImport={data.addTransactions}
                onImportTransferRow={data.importTransferRow}
                onLearnRule={data.learnMerchantRule}
                merchantRules={data.merchantRules}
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
                accounts={data.accounts}
                transactions={data.transactions}
                assets={data.assets}
                liabilities={data.liabilities}
                onAddAsset={data.addAsset}
                onUpdateAsset={data.updateAssetValue}
                onDeleteAsset={data.deleteAsset}
                onAddLiability={data.addLiability}
                onUpdateLiability={data.updateLiabilityValue}
                onDeleteLiability={data.deleteLiability}
              />
            )}
            {tab === "account" && <AccountTab settings={data.settings} onUpdateSetting={data.updateSetting} />}
          </>
        )}
      </main>
    </div>
  );
}
