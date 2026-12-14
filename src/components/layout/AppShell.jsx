import React, { useEffect } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BottomNav from "./BottomNav";
import { useAuthStore } from "../../store/useAuthStore";
import { useBankStore } from "../../store/useBankStore";

const PATH_TO_TAB = {
  "/dashboard": "home",
  "/transfers": "transfers",
  "/deposit": "home",
  "/cards": "cards",
  "/history": "history",
  "/profile": "profile",
  "/kyc": "profile",
};

const TAB_TO_PATH = {
  home: "/dashboard",
  transfers: "/transfers",
  deposit: "/deposit",
  cards: "/cards",
  history: "/history",
  profile: "/profile",
  kyc: "/kyc",
};

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const activeTab = PATH_TO_TAB[location.pathname] || "home";

  useEffect(() => {
    if (user?.id && typeof fetchTransactions === "function") {
      fetchTransactions(user.id);
    }
  }, [user?.id, fetchTransactions]);

  const handleNavigate = (targetKey) => {
    const targetPath =
      TAB_TO_PATH[targetKey] || (targetKey.startsWith("/") ? targetKey : null);
    if (targetPath && targetPath !== location.pathname) {
      navigate(targetPath);
    }
  };

  return (
    <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText pb-24">
      <div className="max-w-md mx-auto px-4 pt-5">
        {React.isValidElement(children)
          ? React.cloneElement(children, {
              onOpenKyc: () => navigate("/kyc"),
              onOpenDeposit: () => navigate("/deposit"),
              onOpenTransfer: () => navigate("/transfers"),
              onNavigateTab: handleNavigate,
            })
          : children}
      </div>

      <BottomNav activeTab={activeTab} setActiveTab={handleNavigate} />
    </div>
  );
}