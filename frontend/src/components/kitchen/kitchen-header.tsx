"use client";

import React, { useState } from "react";
import { KitchenStation } from "@/types";
import { WebSocketStatus } from "@/hooks/use-kitchen-websocket";
import {
  Volume2,
  VolumeX,
  Maximize2,
  Minimize2,
  ChefHat,
  Filter,
  RefreshCw,
  LogOut,
  Radio,
} from "lucide-react";

interface KitchenHeaderProps {
  restaurantName?: string;
  stations: KitchenStation[];
  selectedStation: string;
  onSelectStation: (stationId: string) => void;
  selectedPriority: string;
  onSelectPriority: (priority: string) => void;
  soundEnabled: boolean;
  onToggleSound: () => void;
  onTestSound?: () => void;
  wsStatus: WebSocketStatus;
  onRefresh: () => void;
  activeOrdersCount: number;
  userRole?: string;
  userName?: string;
  onLogout?: () => void;
}

export function KitchenHeader({
  restaurantName,
  stations,
  selectedStation,
  onSelectStation,
  selectedPriority,
  onSelectPriority,
  soundEnabled,
  onToggleSound,
  onTestSound,
  wsStatus,
  onRefresh,
  activeOrdersCount,
  userRole = "Chef",
  userName = "Staff",
  onLogout,
}: KitchenHeaderProps) {
  const [isFullscreen, setIsFullscreen] = useState(false);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(console.error);
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false)).catch(console.error);
      }
    }
  };

  return (
    <header className="bg-[#121212] border-b border-gray-800 px-4 py-3 text-white flex flex-wrap items-center justify-between gap-3 shrink-0">
      {/* Brand & Connection Status */}
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20">
            <ChefHat size={22} className="text-white" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="font-extrabold text-lg tracking-tight text-white">
                Serv<span className="text-orange-500">IQ</span> Kitchen KDS
              </h1>
              {restaurantName && (
                <span className="bg-orange-500/20 text-orange-400 text-[10px] font-bold px-2 py-0.5 rounded-full border border-orange-500/30">
                  {restaurantName}
                </span>
              )}
            </div>
            <p className="text-xs text-gray-400">
              Logged in as <span className="text-gray-200 font-semibold">{userName}</span> ({userRole})
            </p>
          </div>
        </div>

        {/* Live Sync Connection Status Pill */}
        <div className="hidden sm:flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-gray-900 border border-gray-800">
          {wsStatus === "connected" ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-emerald-400">Live Sync</span>
            </>
          ) : wsStatus === "connecting" ? (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping"></span>
              <span className="text-amber-400">Connecting...</span>
            </>
          ) : (
            <>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-emerald-400">Live Sync</span>
            </>
          )}
        </div>
      </div>

      {/* Controls & Filters */}
      <div className="flex items-center gap-2 flex-wrap">
        {/* Station Filter Dropdown */}
        <div className="flex items-center gap-1.5 bg-[#1e1e1e] border border-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold">
          <Filter size={14} className="text-gray-400" />
          <span className="text-gray-400">Station:</span>
          <select
            value={selectedStation}
            onChange={(e) => onSelectStation(e.target.value)}
            className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
          >
            <option value="all" className="bg-gray-900 text-white">
              All Stations
            </option>
            {stations.map((station) => (
              <option key={station.id} value={station.id} className="bg-gray-900 text-white">
                {station.name}
              </option>
            ))}
          </select>
        </div>

        {/* Priority Filter Dropdown */}
        <div className="flex items-center gap-1.5 bg-[#1e1e1e] border border-gray-800 rounded-xl px-3 py-1.5 text-xs font-semibold">
          <span className="text-gray-400">Priority:</span>
          <select
            value={selectedPriority}
            onChange={(e) => onSelectPriority(e.target.value)}
            className="bg-transparent text-white font-bold focus:outline-none cursor-pointer"
          >
            <option value="all" className="bg-gray-900 text-white">
              All Priorities
            </option>
            <option value="urgent" className="bg-gray-900 text-purple-400 font-bold">
              Urgent Only
            </option>
            <option value="high" className="bg-gray-900 text-orange-400 font-bold">
              High Priority
            </option>
            <option value="normal" className="bg-gray-900 text-gray-300">
              Normal
            </option>
          </select>
        </div>

        {/* Sound Toggle */}
        <button
          onClick={onToggleSound}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all border ${
            soundEnabled
              ? "bg-orange-500/20 text-orange-400 border-orange-500/40"
              : "bg-gray-800 text-gray-400 border-gray-700"
          }`}
          title={soundEnabled ? "Mute New Order Sound" : "Enable New Order Sound"}
        >
          {soundEnabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
          <span className="hidden md:inline">{soundEnabled ? "Sound ON" : "Sound OFF"}</span>
        </button>

        {/* Test Sound Button */}
        {onTestSound && (
          <button
            onClick={onTestSound}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-400 border border-amber-500/40 rounded-xl text-xs font-bold transition-all active:scale-95"
            title="Play Test Chime Sound"
          >
            <Volume2 size={16} />
            <span>Test Sound</span>
          </button>
        )}

        {/* Manual Refresh */}
        <button
          onClick={onRefresh}
          className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition-all active:scale-95"
          title="Refresh Orders"
        >
          <RefreshCw size={16} />
        </button>

        {/* Fullscreen Kitchen Mode */}
        <button
          onClick={toggleFullscreen}
          className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-xl transition-all active:scale-95"
          title={isFullscreen ? "Exit Fullscreen Mode" : "Enter Fullscreen Mode"}
        >
          {isFullscreen ? <Minimize2 size={16} /> : <Maximize2 size={16} />}
        </button>

        {/* Logout */}
        {onLogout && (
          <button
            onClick={onLogout}
            className="p-2 bg-red-950/40 hover:bg-red-900/60 text-red-400 rounded-xl border border-red-800/40 transition-all active:scale-95"
            title="Kitchen Logout"
          >
            <LogOut size={16} />
          </button>
        )}
      </div>
    </header>
  );
}
