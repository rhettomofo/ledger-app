"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import { DEFAULT_CATEGORIES, CATEGORY_COLORS, normalizeDesc } from "./constants";

export function useLedgerData() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [goals, setGoals] = useState([]);
  const [assets, setAssets] = useState([]);
  const [liabilities, setLiabilities] = useState([]);
  const [merchantRules, setMerchantRules] = useState([]);
  const [settings, setSettings] = useState({ suggest_bulk_categorize: true });
  const [loading, setLoading] = useState(true);
  const [initialized, setInitialized] = useState(false);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");

    const [accRes, txRes, budRes, catRes, goalRes, assetRes, liabRes, ruleRes, settingsRes] = await Promise.all([
      supabase.from("accounts").select("*").order("created_at"),
      supabase.from("transactions").select("*").order("date", { ascending: false }),
      supabase.from("budgets").select("*"),
      supabase.from("categories").select("*"),
      supabase.from("goals").select("*").order("created_at"),
      supabase.from("assets").select("*").order("created_at"),
      supabase.from("liabilities").select("*").order("created_at"),
      supabase.from("merchant_rules").select("*"),
      supabase.from("user_settings").select("*").maybeSingle(),
    ]);

    if (accRes.error) setError(accRes.error.message);
    if (txRes.error) setError(txRes.error.message);
    if (budRes.error) setError(budRes.error.message);
    if (catRes.error) setError(catRes.error.message);
    if (goalRes.error) setError(goalRes.error.message);
    if (assetRes.error) setError(assetRes.error.message);
    if (liabRes.error) setError(liabRes.error.message);
    if (ruleRes.error) setError(ruleRes.error.message);
    if (settingsRes.error) setError(settingsRes.error.message);

    setAccounts(accRes.data || []);
    setTransactions(txRes.data || []);
    setBudgets(budRes.data || []);
    setCategories(catRes.data || []);
    setGoals(goalRes.data || []);
    setAssets(assetRes.data || []);
    setLiabilities(liabRes.data || []);
    setMerchantRules(ruleRes.data || []);
    setSettings(settingsRes.data || { suggest_bulk_categorize: true });
    setLoading(false);
    setInitialized(true);
  }, [user]);

  useEffect(() => {
    if (user) loadAll();
  }, [user, loadAll]);

  // Merge default categories with any the user has added, for dropdowns.
  const categoryNames = Array.from(new Set([
    ...DEFAULT_CATEGORIES,
    ...categories.map((c) => c.name),
  ]));
  const categoryColors = { ...CATEGORY_COLORS, ...Object.fromEntries(categories.map((c) => [c.name, c.color])) };

  // ---- Accounts ----
  const addAccount = async (account) => {
    const { error } = await supabase.from("accounts").insert({ ...account, user_id: user.id });
    if (error) setError(error.message); else loadAll();
  };
  const updateAccount = async (id, updates) => {
    const target = accounts.find((a) => a.id === id);
    const { error } = await supabase.from("accounts").update(updates).eq("id", id);
    if (error) { setError(error.message); return; }
    // Cascade a rename to existing transactions that reference the old name.
    if (updates.name && target && updates.name !== target.name) {
      await supabase.from("transactions").update({ account: updates.name }).eq("account", target.name).eq("user_id", user.id);
    }
    loadAll();
  };
  const deleteAccount = async (id) => {
    const { error } = await supabase.from("accounts").delete().eq("id", id);
    if (error) setError(error.message); else loadAll();
  };

  // ---- Merchant memory (remembers "this vendor = this category") ----
  const learnMerchantRule = async (description, category) => {
    if (!description || !category || category === "Transfer") return;
    const merchant_key = normalizeDesc(description);
    if (!merchant_key) return;
    await supabase
      .from("merchant_rules")
      .upsert({ user_id: user.id, merchant_key, category, updated_at: new Date().toISOString() }, { onConflict: "user_id,merchant_key" });
    // Refresh just the rules list rather than the whole dataset, so this
    // doesn't cause a visible reload every time someone edits a category.
    const { data } = await supabase.from("merchant_rules").select("*");
    setMerchantRules(data || []);
  };

  // ---- Settings ----
  const updateSetting = async (key, value) => {
    setSettings((prev) => ({ ...prev, [key]: value })); // update immediately, no waiting on a reload
    const { error } = await supabase
      .from("user_settings")
      .upsert({ user_id: user.id, [key]: value }, { onConflict: "user_id" });
    if (error) setError(error.message);
  };

  // ---- Transactions ----
  const addTransaction = async (tx) => {
    const { error } = await supabase.from("transactions").insert({ ...tx, user_id: user.id });
    if (error) { setError(error.message); return; }
    if (tx.category) learnMerchantRule(tx.description, tx.category);
    loadAll();
  };
  const addTransactions = async (txList) => {
    const rows = txList.map((t) => ({ ...t, user_id: user.id }));
    const { error } = await supabase.from("transactions").insert(rows);
    if (error) setError(error.message); else loadAll();
    return { error };
  };

  // A transfer writes two linked rows — money leaving one account and
  // arriving in another — both flagged so they're excluded from spending
  // and income totals (it's not new spending or new income, just your own
  // money moving between your own accounts). `amount` is signed from the
  // perspective of `account`: negative means money left this account,
  // positive means money arrived here — direction is derived from that,
  // so nothing else needs to separately track "from vs to."
  const addTransfer = async ({ account, otherAccount, amount, date, note }) => {
    const groupId = crypto.randomUUID();
    const label = note?.trim() ? note.trim() : "Transfer";
    const magnitude = Math.abs(amount);
    const outgoing = amount < 0;
    const fromAccount = outgoing ? account : otherAccount;
    const toAccount = outgoing ? otherAccount : account;
    const rows = [
      {
        user_id: user.id,
        date,
        description: `${label} to ${toAccount}`,
        category: "Transfer",
        amount: -magnitude,
        account: fromAccount,
        is_transfer: true,
        transfer_group_id: groupId,
      },
      {
        user_id: user.id,
        date,
        description: `${label} from ${fromAccount}`,
        category: "Transfer",
        amount: magnitude,
        account: toAccount,
        is_transfer: true,
        transfer_group_id: groupId,
      },
    ];
    const { error } = await supabase.from("transactions").insert(rows);
    if (error) setError(error.message); else loadAll();
  };

  // Turns an already-imported or manually-added transaction into a proper
  // linked transfer — e.g. reclassifying an imported "credit card payment"
  // row. Removes the original single row and creates the linked pair in
  // its place, using the original date/amount/description.
  const convertTransactionToTransfer = async (transaction, otherAccount) => {
    await supabase.from("transactions").delete().eq("id", transaction.id);
    await addTransfer({
      account: transaction.account,
      otherAccount,
      amount: Number(transaction.amount),
      date: transaction.date,
      note: transaction.description,
    });
  };

  // Used when importing a CSV row that's marked as a Transfer. If a
  // matching counterpart is already sitting in the data (e.g. imported
  // earlier from the other account's own export), this inserts the new
  // row and links the two together rather than creating a synthetic
  // second row on top of one that already exists.
  const importTransferRow = async (row, existingMatch) => {
    if (existingMatch) {
      const { otherAccount, ...rowData } = row;
      const { data, error } = await supabase.from("transactions").insert({ ...rowData, user_id: user.id }).select().single();
      if (error) { setError(error.message); return; }
      await linkExistingTransfer(data, existingMatch);
    } else {
      await addTransfer({ account: row.account, otherAccount: row.otherAccount, amount: row.amount, date: row.date, note: row.description });
    }
  };


  // separate real, imported rows (e.g. a payment shows up in both your
  // checking account's export and your credit card's own export). Rather
  // than deleting anything or creating a new synthetic row, this just
  // marks the two existing rows as a linked pair.
  const linkExistingTransfer = async (txA, txB) => {
    const groupId = crypto.randomUUID();
    const { error } = await supabase
      .from("transactions")
      .update({ is_transfer: true, transfer_group_id: groupId, category: "Transfer" })
      .in("id", [txA.id, txB.id]);
    if (error) setError(error.message); else loadAll();
  };

  const updateTransactionCategory = async (id, category) => {
    const target = transactions.find((t) => t.id === id);
    const { error } = await supabase.from("transactions").update({ category }).eq("id", id);
    if (error) { setError(error.message); return; }
    if (target) learnMerchantRule(target.description, category);
    loadAll();
  };

  // Applies a category to several transactions at once — used by the
  // "apply this to the other N transactions from this vendor too" prompt.
  const bulkUpdateCategory = async (ids, category) => {
    if (!ids || ids.length === 0) return;
    const { error } = await supabase.from("transactions").update({ category }).in("id", ids);
    if (error) setError(error.message); else loadAll();
  };

  const deleteTransaction = async (id) => {
    const target = transactions.find((t) => t.id === id);
    if (target?.is_transfer && target.transfer_group_id) {
      // Delete both sides of the transfer together, so you never end up
      // with only half of it still sitting in your history.
      const { error } = await supabase.from("transactions").delete().eq("transfer_group_id", target.transfer_group_id);
      if (error) setError(error.message); else loadAll();
      return;
    }
    const { error } = await supabase.from("transactions").delete().eq("id", id);
    if (error) setError(error.message); else loadAll();
  };

  // ---- Budgets (upsert by category) ----
  const setBudgetLimit = async (category, monthly_limit) => {
    const { error } = await supabase
      .from("budgets")
      .upsert({ user_id: user.id, category, monthly_limit }, { onConflict: "user_id,category" });
    if (error) setError(error.message); else loadAll();
  };

  // ---- Categories ----
  const addCategory = async (name, color) => {
    const { error } = await supabase.from("categories").insert({ user_id: user.id, name, color });
    if (error) setError(error.message); else loadAll();
  };

  // Recolors any category — including a built-in one like "Groceries" —
  // by storing (or updating) an entry for it in the categories table.
  const updateCategoryColor = async (name, color) => {
    const { error } = await supabase
      .from("categories")
      .upsert({ user_id: user.id, name, color }, { onConflict: "user_id,name" });
    if (error) setError(error.message); else loadAll();
  };

  // Renaming only applies to categories you created yourself — the
  // built-in ones (Groceries, Dining, etc.) aren't stored as real rows,
  // so there's nothing in the database to safely rename. This cascades
  // the new name across every place the old name is referenced.
  const renameCategory = async (categoryRow, newName, color) => {
    const oldName = categoryRow.name;
    if (newName !== oldName) {
      await supabase.from("transactions").update({ category: newName }).eq("category", oldName).eq("user_id", user.id);
      await supabase.from("budgets").update({ category: newName }).eq("category", oldName).eq("user_id", user.id);
      await supabase.from("merchant_rules").update({ category: newName }).eq("category", oldName).eq("user_id", user.id);
    }
    const { error } = await supabase.from("categories").update({ name: newName, color }).eq("id", categoryRow.id);
    if (error) setError(error.message); else loadAll();
  };

  // ---- Savings Goals ----
  const addGoal = async (goal) => {
    const { error } = await supabase.from("goals").insert({ ...goal, user_id: user.id });
    if (error) setError(error.message); else loadAll();
  };
  const contributeToGoal = async (id, amount) => {
    const target = goals.find((g) => g.id === id);
    if (!target) return;
    const newCurrent = Math.max(0, Number(target.current) + amount);
    const { error } = await supabase.from("goals").update({ current: newCurrent }).eq("id", id);
    if (error) setError(error.message); else loadAll();
  };
  const deleteGoal = async (id) => {
    const { error } = await supabase.from("goals").delete().eq("id", id);
    if (error) setError(error.message); else loadAll();
  };

  // ---- Assets ----
  const addAsset = async (asset) => {
    const { error } = await supabase.from("assets").insert({ ...asset, user_id: user.id });
    if (error) setError(error.message); else loadAll();
  };
  const updateAssetValue = async (id, value) => {
    const { error } = await supabase.from("assets").update({ value }).eq("id", id);
    if (error) setError(error.message); else loadAll();
  };
  const deleteAsset = async (id) => {
    const { error } = await supabase.from("assets").delete().eq("id", id);
    if (error) setError(error.message); else loadAll();
  };

  // ---- Liabilities (debts) ----
  const addLiability = async (liability) => {
    const { error } = await supabase.from("liabilities").insert({ ...liability, user_id: user.id });
    if (error) setError(error.message); else loadAll();
  };
  const updateLiabilityValue = async (id, value) => {
    const { error } = await supabase.from("liabilities").update({ value }).eq("id", id);
    if (error) setError(error.message); else loadAll();
  };
  const deleteLiability = async (id) => {
    const { error } = await supabase.from("liabilities").delete().eq("id", id);
    if (error) setError(error.message); else loadAll();
  };

  return {
    loading, initialized, error, setError,
    accounts, transactions, budgets, categoryNames, categoryColors, categories,
    goals, assets, liabilities, merchantRules, settings,
    addAccount, updateAccount, deleteAccount,
    addTransaction, addTransactions, addTransfer, convertTransactionToTransfer, linkExistingTransfer, importTransferRow, updateTransactionCategory, bulkUpdateCategory, deleteTransaction,
    setBudgetLimit,
    addCategory, updateCategoryColor, renameCategory,
    learnMerchantRule,
    updateSetting,
    addGoal, contributeToGoal, deleteGoal,
    addAsset, updateAssetValue, deleteAsset,
    addLiability, updateLiabilityValue, deleteLiability,
    reload: loadAll,
  };
}
