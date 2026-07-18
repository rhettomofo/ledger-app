"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabaseClient";
import { useAuth } from "./AuthContext";
import { DEFAULT_CATEGORIES, CATEGORY_COLORS } from "./constants";

export function useLedgerData() {
  const { user } = useAuth();
  const [accounts, setAccounts] = useState([]);
  const [transactions, setTransactions] = useState([]);
  const [budgets, setBudgets] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const loadAll = useCallback(async () => {
    if (!user) return;
    setLoading(true);
    setError("");

    const [accRes, txRes, budRes, catRes] = await Promise.all([
      supabase.from("accounts").select("*").order("created_at"),
      supabase.from("transactions").select("*").order("date", { ascending: false }),
      supabase.from("budgets").select("*"),
      supabase.from("categories").select("*"),
    ]);

    if (accRes.error) setError(accRes.error.message);
    if (txRes.error) setError(txRes.error.message);
    if (budRes.error) setError(budRes.error.message);
    if (catRes.error) setError(catRes.error.message);

    setAccounts(accRes.data || []);
    setTransactions(txRes.data || []);
    setBudgets(budRes.data || []);
    setCategories(catRes.data || []);
    setLoading(false);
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

  // ---- Transactions ----
  const addTransaction = async (tx) => {
    const { error } = await supabase.from("transactions").insert({ ...tx, user_id: user.id });
    if (error) setError(error.message); else loadAll();
  };
  const addTransactions = async (txList) => {
    const rows = txList.map((t) => ({ ...t, user_id: user.id }));
    const { error } = await supabase.from("transactions").insert(rows);
    if (error) setError(error.message); else loadAll();
    return { error };
  };
  const deleteTransaction = async (id) => {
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

  return {
    loading, error, setError,
    accounts, transactions, budgets, categoryNames, categoryColors,
    addAccount, updateAccount, deleteAccount,
    addTransaction, addTransactions, deleteTransaction,
    setBudgetLimit,
    addCategory,
    reload: loadAll,
  };
}
