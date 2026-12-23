"use client";

import React, { useState, useEffect, useRef } from "react";
import {
  Bell,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Receipt,
  XCircle,
  Check,
  Sparkles,
  ChevronRight,
} from "lucide-react";
import { useNotifications } from "@/hooks/use-notifications";

export function NotificationCenter() {
  const [isOpen, setIsOpen] = useState(false);
  const [filter, setFilter] = useState<"all" | "unread">("all");
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [isOpen]);

  const filteredNotifs = notifications.filter((n) => {
    if (filter === "unread") return !n.is_read;
    return true;
  });

  const getNotifIcon = (type: string) => {
    switch (type) {
      case "ORDER_READY":
        return <CheckCircle2 size={16} className="text-emerald-400" />;
      case "ORDER_DELAYED":
      case "KITCHEN_ATTENTION":
      case "SERVICE_ATTENTION":
        return <AlertTriangle size={16} className="text-red-400" />;
      case "BILL_REQUESTED":
        return <Receipt size={16} className="text-yellow-400" />;
      case "ORDER_CANCELLED":
        return <XCircle size={16} className="text-purple-400" />;
      default:
        return <Bell size={16} className="text-orange-400" />;
    }
  };

  return (
    <div ref={containerRef} className="relative z-[9999]">
      {/* Bell Button Icon */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative p-2.5 rounded-2xl bg-gray-900/90 border border-gray-800 text-gray-300 hover:text-white hover:border-gray-700 transition-all active:scale-95 shadow-lg"
        title="Notification Center"
      >
        <Bell size={18} />
        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[20px] h-5 bg-gradient-to-r from-orange-500 to-red-500 text-white font-extrabold text-[10px] rounded-full flex items-center justify-center px-1 shadow-lg shadow-orange-500/30 animate-pulse border border-gray-900">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Notifications Dropdown Panel */}
      {isOpen && (
        <div className="absolute right-0 mt-3 w-80 sm:w-96 z-[99999] bg-[#0a0a0c]/98 backdrop-blur-3xl text-white border border-gray-700/80 rounded-3xl shadow-[0_30px_90px_rgba(0,0,0,1)] overflow-hidden animate-in fade-in slide-in-from-top-3 duration-200">
          {/* Header */}
          <div className="p-4 border-b border-gray-800/80 bg-gradient-to-r from-gray-950/90 via-[#141417]/90 to-gray-950/90 backdrop-blur-xl flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h4 className="font-extrabold text-sm text-white">Notifications</h4>
              {unreadCount > 0 && (
                <span className="bg-orange-500/20 text-orange-400 text-[10px] font-extrabold px-2 py-0.5 rounded-full border border-orange-500/30">
                  {unreadCount} Unread
                </span>
              )}
            </div>
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="text-[11px] font-bold text-orange-400 hover:text-orange-300 transition-colors flex items-center gap-1"
              >
                <Check size={14} /> Mark all read
              </button>
            )}
          </div>

          {/* Filter Pills */}
          <div className="flex border-b border-gray-800 bg-gray-950/60 p-2 gap-1">
            <button
              onClick={() => setFilter("all")}
              className={`flex-1 py-1.5 rounded-xl font-extrabold text-xs transition-all ${
                filter === "all" ? "bg-orange-500 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              All ({notifications.length})
            </button>
            <button
              onClick={() => setFilter("unread")}
              className={`flex-1 py-1.5 rounded-xl font-extrabold text-xs transition-all ${
                filter === "unread" ? "bg-orange-500 text-white" : "text-gray-400 hover:text-white"
              }`}
            >
              Unread ({unreadCount})
            </button>
          </div>

          {/* Notification Item List */}
          <div className="max-h-80 overflow-y-auto divide-y divide-gray-800/60 no-scrollbar">
            {filteredNotifs.length > 0 ? (
              filteredNotifs.map((n) => (
                <div
                  key={n.id}
                  onClick={() => markAsRead(n.id)}
                  className={`p-3.5 flex items-start gap-3 hover:bg-gray-900/60 cursor-pointer transition-colors ${
                    !n.is_read ? "bg-orange-500/5" : "opacity-80"
                  }`}
                >
                  <div className="p-2 rounded-xl bg-gray-900 border border-gray-800 shrink-0 mt-0.5">
                    {getNotifIcon(n.type)}
                  </div>
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-xs text-white">{n.title}</span>
                      {!n.is_read && (
                        <span className="w-2 h-2 rounded-full bg-orange-500 shrink-0"></span>
                      )}
                    </div>
                    <p className="text-[11px] text-gray-300 leading-snug">{n.message}</p>
                    <p className="text-[10px] text-gray-500 font-medium">
                      {n.created_at ? new Date(n.created_at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Just now"}
                    </p>
                  </div>
                </div>
              ))
            ) : (
              <div className="p-8 text-center text-xs text-gray-500">
                No notifications right now.
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
