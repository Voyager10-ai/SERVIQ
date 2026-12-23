"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { Order, OrderItem, KitchenStation } from "@/types";
import { useKitchenOrders } from "@/hooks/use-kitchen-orders";
import { KitchenHeader } from "@/components/kitchen/kitchen-header";
import { KitchenColumn } from "@/components/kitchen/kitchen-column";
import { CancelOrderModal } from "@/components/kitchen/cancel-order-modal";
import { ItemUnavailableModal } from "@/components/kitchen/item-unavailable-modal";
import { removeToken } from "@/lib/auth";

let sharedAudioCtx: AudioContext | null = null;

function getOrCreateAudioContext() {
  if (typeof window === "undefined") return null;
  if (!sharedAudioCtx) {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (AudioContextClass) {
      sharedAudioCtx = new AudioContextClass();
    }
  }
  if (sharedAudioCtx && sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

// Play audio alert tone for new orders using Web Audio API
export function playNewOrderSound() {
  try {
    const ctx = getOrCreateAudioContext();
    if (!ctx) return;

    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    // Play a distinct 3-note kitchen bell chime (E5 -> G#5 -> B5)
    const frequencies = [659.25, 830.61, 987.77];
    frequencies.forEach((freq, idx) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();

      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, now + idx * 0.12);

      gain.gain.setValueAtTime(0.01, now + idx * 0.12);
      gain.gain.linearRampToValueAtTime(0.5, now + idx * 0.12 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.12 + 0.5);

      osc.connect(gain);
      gain.connect(ctx.destination);

      osc.start(now + idx * 0.12);
      osc.stop(now + idx * 0.12 + 0.5);
    });
  } catch (err) {
    console.error("Audio play error:", err);
  }
}

export default function KitchenDashboardPage() {
  const router = useRouter();
  const [kitchenUser, setKitchenUser] = useState<any>(null);
  const [stations, setStations] = useState<KitchenStation[]>([]);
  const [selectedStation, setSelectedStation] = useState("all");
  const [selectedPriority, setSelectedPriority] = useState("all");
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [audioUnlocked, setAudioUnlocked] = useState(false);

  // Modals state
  const [cancelModalOrder, setCancelModalOrder] = useState<Order | null>(null);
  const [itemUnavailableModal, setItemUnavailableModal] = useState<{
    order: Order | null;
    item: OrderItem | null;
  }>({ order: null, item: null });

  // Mobile active tab view ("new" | "preparing" | "ready")
  const [activeTab, setActiveTab] = useState<"new" | "preparing" | "ready">("new");

  const unlockAudio = useCallback(() => {
    const ctx = getOrCreateAudioContext();
    if (ctx && ctx.state === "running") {
      setAudioUnlocked(true);
    } else if (ctx) {
      ctx.resume().then(() => setAudioUnlocked(true)).catch(() => {});
    }
  }, []);

  useEffect(() => {
    const handleUserGesture = () => {
      unlockAudio();
    };

    window.addEventListener("click", handleUserGesture);
    window.addEventListener("keydown", handleUserGesture);
    window.addEventListener("touchstart", handleUserGesture);

    return () => {
      window.removeEventListener("click", handleUserGesture);
      window.removeEventListener("keydown", handleUserGesture);
      window.removeEventListener("touchstart", handleUserGesture);
    };
  }, [unlockAudio]);

  useEffect(() => {
    // Load logged-in user details from local storage
    const stored = localStorage.getItem("serviq_kitchen_user");
    if (stored) {
      try {
        setKitchenUser(JSON.parse(stored));
      } catch (e) {
        console.error("User parse error:", e);
      }
    }

    // Fetch stations
    api
      .get("/kitchen/stations")
      .then((res) => setStations(res.data.stations || []))
      .catch(() => setStations([]));
  }, []);

  const handleNewOrderSound = useCallback(() => {
    if (soundEnabled) {
      unlockAudio();
      playNewOrderSound();
    }
  }, [soundEnabled, unlockAudio]);

  const {
    orders,
    isLoading,
    error,
    wsStatus,
    refreshOrders,
    setOrders,
  } = useKitchenOrders({
    restaurantId: kitchenUser?.restaurant_id,
    stationId: selectedStation,
    sortBy: "oldest",
    soundEnabled,
    onNewOrderReceived: handleNewOrderSound,
  });

  const handleLogout = () => {
    removeToken();
    localStorage.removeItem("serviq_kitchen_user");
    router.push("/kitchen");
  };

  // Kitchen Order Actions
  const handleAcceptOrder = async (orderId: string) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/accept`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to accept order.");
    }
  };

  const handleStartPreparing = async (orderId: string) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/start-preparing`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to start preparation.");
    }
  };

  const handleMarkReady = async (orderId: string) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/ready`);
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to mark order ready.");
    }
  };

  const handleItemStatusChange = async (orderId: string, itemId: string, newStatus: string) => {
    try {
      const { data } = await api.patch(`/order-items/${itemId}?order_id=${orderId}`, {
        status: newStatus,
      });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update item status.");
    }
  };

  const handleConfirmCancelOrder = async (orderId: string, reason: string) => {
    try {
      const { data } = await api.post(`/orders/${orderId}/cancel`, { reason });
      setOrders((prev) => prev.filter((o) => o.id !== orderId));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to cancel order.");
    }
  };

  const handleConfirmItemUnavailable = async (orderId: string, itemId: string, reason: string) => {
    try {
      const { data } = await api.post(`/order-items/${itemId}/cancel?order_id=${orderId}`, { reason });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to mark item unavailable.");
    }
  };

  const handleUpdatePriority = async (orderId: string, priority: string) => {
    try {
      const { data } = await api.patch(`/orders/${orderId}/priority`, { priority });
      setOrders((prev) => prev.map((o) => (o.id === orderId ? data.order : o)));
    } catch (err: any) {
      alert(err.response?.data?.detail || "Failed to update priority.");
    }
  };

  // Filter orders by priority if selected
  const filteredOrders = orders.filter((o) => {
    if (selectedPriority !== "all" && o.priority !== selectedPriority) {
      return false;
    }
    return true;
  });

  // Categorize orders into Kanban columns
  const newOrders = filteredOrders.filter(
    (o) => o.status === "Waiting for Order" || o.status === "Order Confirmed"
  );
  const preparingOrders = filteredOrders.filter(
    (o) => o.status === "Accepted" || o.status === "Preparing"
  );
  const readyOrders = filteredOrders.filter((o) => o.status === "Ready");

  return (
    <div className="h-screen flex flex-col bg-[#090909] text-white overflow-hidden select-none">
      {/* KDS Header */}
      <KitchenHeader
        restaurantName={kitchenUser?.restaurant_name}
        stations={stations}
        selectedStation={selectedStation}
        onSelectStation={setSelectedStation}
        selectedPriority={selectedPriority}
        onSelectPriority={setSelectedPriority}
        soundEnabled={soundEnabled}
        onToggleSound={() => setSoundEnabled(!soundEnabled)}
        onTestSound={playNewOrderSound}
        wsStatus={wsStatus}
        onRefresh={refreshOrders}
        activeOrdersCount={orders.length}
        userRole={kitchenUser?.role || "Kitchen Staff"}
        userName={kitchenUser?.full_name || "Staff"}
        onLogout={handleLogout}
      />

      {/* Audio Permission Unlock Alert Banner */}
      {!audioUnlocked && (
        <div
          onClick={() => {
            unlockAudio();
            playNewOrderSound();
          }}
          className="bg-amber-500/20 border-b border-amber-500/40 text-amber-300 text-xs font-bold px-4 py-2 flex items-center justify-between cursor-pointer hover:bg-amber-500/30 transition-all"
        >
          <div className="flex items-center gap-2">
            <span className="animate-pulse">🔊</span>
            <span>Click anywhere or tap here to enable live kitchen order sound alerts</span>
          </div>
          <span className="bg-amber-500 text-black text-[10px] uppercase font-extrabold px-2 py-0.5 rounded-full">
            Enable Audio
          </span>
        </div>
      )}

      {/* Mobile Kanban Tab Selector */}
      <div className="md:hidden flex border-b border-gray-800 bg-[#121212] p-2 gap-1">
        <button
          onClick={() => setActiveTab("new")}
          className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "new" ? "bg-blue-600 text-white" : "bg-gray-800 text-gray-400"
          }`}
        >
          New ({newOrders.length})
        </button>
        <button
          onClick={() => setActiveTab("preparing")}
          className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "preparing" ? "bg-orange-500 text-white" : "bg-gray-800 text-gray-400"
          }`}
        >
          Preparing ({preparingOrders.length})
        </button>
        <button
          onClick={() => setActiveTab("ready")}
          className={`flex-1 py-2.5 rounded-xl font-extrabold text-xs flex items-center justify-center gap-1.5 transition-all ${
            activeTab === "ready" ? "bg-emerald-500 text-black font-extrabold" : "bg-gray-800 text-gray-400"
          }`}
        >
          Ready ({readyOrders.length})
        </button>
      </div>

      {/* Main KDS Kanban Board Grid */}
      <main className="flex-1 p-4 overflow-hidden">
        {isLoading ? (
          <div className="h-full flex items-center justify-center text-gray-400 text-sm">
            Loading Kitchen Display System...
          </div>
        ) : error ? (
          <div className="h-full flex items-center justify-center text-red-400 text-sm">
            {error}
          </div>
        ) : (
          <div className="h-full flex gap-4 overflow-x-auto no-scrollbar">
            {/* Column 1: New Orders */}
            <div className={`flex-1 h-full ${activeTab !== "new" ? "hidden md:flex" : "flex"}`}>
              <KitchenColumn
                title="New Orders"
                type="new"
                orders={newOrders}
                onAccept={handleAcceptOrder}
                onCancelOrder={setCancelModalOrder}
                onItemUnavailable={(order, item) => setItemUnavailableModal({ order, item })}
                onUpdatePriority={handleUpdatePriority}
              />
            </div>

            {/* Column 2: Preparing */}
            <div className={`flex-1 h-full ${activeTab !== "preparing" ? "hidden md:flex" : "flex"}`}>
              <KitchenColumn
                title="Preparing"
                type="preparing"
                orders={preparingOrders}
                onStartPreparing={handleStartPreparing}
                onMarkReady={handleMarkReady}
                onItemStatusChange={handleItemStatusChange}
                onCancelOrder={setCancelModalOrder}
                onItemUnavailable={(order, item) => setItemUnavailableModal({ order, item })}
                onUpdatePriority={handleUpdatePriority}
              />
            </div>

            {/* Column 3: Ready */}
            <div className={`flex-1 h-full ${activeTab !== "ready" ? "hidden md:flex" : "flex"}`}>
              <KitchenColumn
                title="Ready for Pickup"
                type="ready"
                orders={readyOrders}
                onItemStatusChange={handleItemStatusChange}
              />
            </div>
          </div>
        )}
      </main>

      {/* Cancel Order Modal */}
      <CancelOrderModal
        order={cancelModalOrder}
        isOpen={!!cancelModalOrder}
        onClose={() => setCancelModalOrder(null)}
        onConfirmCancel={handleConfirmCancelOrder}
      />

      {/* Item Unavailable Modal */}
      <ItemUnavailableModal
        order={itemUnavailableModal.order}
        item={itemUnavailableModal.item}
        isOpen={!!itemUnavailableModal.order}
        onClose={() => setItemUnavailableModal({ order: null, item: null })}
        onConfirmUnavailable={handleConfirmItemUnavailable}
      />
    </div>
  );
}
