import React, { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import BottomNav from "./BottomNav";
import KycModal from "../modals/KycModal";
import TransferModal from "../modals/TransferModal";
import { useAuthStore } from "../../store/useAuthStore";
import { useBankStore } from "../../store/useBankStore";

const PATH_TO_TAB = {
  "/dashboard": "home",
  "/transfers": "transfers",
  "/cards": "cards",
  "/history": "history",
  "/profile": "profile",
};

const TAB_TO_PATH = {
  home: "/dashboard",
  transfers: "/transfers",
  cards: "/cards",
  history: "/history",
  profile: "/profile",
};

export default function AppShell({ children }) {
  const location = useLocation();
  const navigate = useNavigate();

  const user = useAuthStore((s) => s.user);
  const profile = useAuthStore((s) => s.profile);
  const account = useAuthStore((s) => s.account);
  const fetchTransactions = useBankStore((s) => s.fetchTransactions);

  const [kycModalOpen, setKycModalOpen] = useState(false);
  const [kycDismissedThisSession, setKycDismissedThisSession] = useState(false);
  const [transferModalOpen, setTransferModalOpen] = useState(false);

  const activeTab = PATH_TO_TAB[location.pathname] || "home";
  const kycStatus = profile?.kyc_status;

  // Load user's in-memory transaction ledger once authenticated
  useEffect(() => {
    if (user?.id) {
      fetchTransactions(user.id);
    }
  }, [user?.id, fetchTransactions]);

  // Auto-open KYC modal ONLY on dashboard when 'unverified' or 'rejected'
  // Stops popping up automatically once 'pending' or 'verified'
  useEffect(() => {
    const isDashboard = location.pathname === "/dashboard";
    const needsVerification = kycStatus === "unverified" || kycStatus === "rejected";

    if (isDashboard && needsVerification && !kycDismissedThisSession) {
      setKycModalOpen(true);
    } else if (kycStatus === "pending" || kycStatus === "verified") {
      setKycModalOpen(false);
    }
  }, [location.pathname, kycStatus, kycDismissedThisSession]);

  const handleTabChange = (tabId) => {
    const targetPath = TAB_TO_PATH[tabId];
    if (targetPath && targetPath !== location.pathname) {
      navigate(targetPath);
    }
  };

  const handleCloseKyc = () => {
    setKycModalOpen(false);
    setKycDismissedThisSession(true);
  };

  const handleManualOpenKyc = () => {
    setKycDismissedThisSession(false);
    setKycModalOpen(true);
  };

  return (
    <div className="min-h-screen bg-mexus-background dark:bg-mexus-darkBg text-mexus-text dark:text-mexus-darkText transition-colors duration-200 pb-24">
      <div className="max-w-md mx-auto px-4 pt-5">
        {React.isValidElement(children)
          ? React.cloneElement(children, {
              onOpenKyc: handleManualOpenKyc,
              onOpenTransfer: () => setTransferModalOpen(true),
              onNavigateTab: handleTabChange,
            })
          : children}
      </div>

      <BottomNav activeTab={activeTab} setActiveTab={handleTabChange} />

      <KycModal
        isOpen={kycModalOpen}
        onClose={handleCloseKyc}
        kycStatus={kycStatus || "unverified"}
      />

      <TransferModal
        isOpen={transferModalOpen}
        onClose={() => setTransferModalOpen(false)}
        account={account}
      />
    </div>
  );
}