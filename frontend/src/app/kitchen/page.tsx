"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import api from "@/lib/api";
import { setToken } from "@/lib/auth";
import { KitchenStation } from "@/types";
import { ChefHat, Lock, UserCheck, ArrowRight, AlertCircle } from "lucide-react";

export default function KitchenLoginPage() {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState("");
  const [password, setPassword] = useState("");
  const [selectedStation, setSelectedStation] = useState("");
  const [stations, setStations] = useState<KitchenStation[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    // Fetch kitchen stations if available
    api
      .get("/kitchen/stations")
      .then((res) => setStations(res.data.stations || []))
      .catch(() => setStations([]));
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);

    try {
      const { data } = await api.post("/kitchen/login", {
        employee_id: employeeId,
        password: password,
        station_id: selectedStation || undefined,
      });

      setToken(data.access_token);
      localStorage.setItem("serviq_kitchen_user", JSON.stringify(data.user));
      router.push("/kitchen/dashboard");
    } catch (err: any) {
      console.error("Kitchen login failed:", err);
      setError(err.response?.data?.detail || "Invalid Employee ID or Password.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#090909] text-white flex flex-col justify-center items-center p-4">
      {/* Background Glow */}
      <div className="absolute w-96 h-96 bg-orange-600/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="w-full max-w-md bg-[#121212] border border-gray-800 rounded-3xl p-6 sm:p-8 shadow-2xl space-y-6 relative z-10 animate-fade-in">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-amber-500 rounded-2xl mx-auto flex items-center justify-center shadow-xl shadow-orange-500/20">
            <ChefHat size={36} className="text-white" />
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight">
            Serv<span className="text-orange-500">IQ</span> Kitchen KDS
          </h1>
          <p className="text-xs text-gray-400">
            Kitchen Display System • Staff & Chef Portal Login
          </p>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="bg-red-500/10 border border-red-500/30 rounded-2xl p-3.5 text-xs text-red-300 flex items-center gap-2">
            <AlertCircle size={18} className="shrink-0 text-red-400" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
              Employee ID / Email
            </label>
            <div className="relative">
              <UserCheck size={18} className="absolute left-3.5 top-3.5 text-gray-500" />
              <input
                type="text"
                value={employeeId}
                onChange={(e) => setEmployeeId(e.target.value)}
                placeholder="e.g. EMP-104 or chef@serviq.com"
                required
                className="w-full pl-10 pr-4 py-3 bg-[#1a1a1a] border border-gray-800 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock size={18} className="absolute left-3.5 top-3.5 text-gray-500" />
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                className="w-full pl-10 pr-4 py-3 bg-[#1a1a1a] border border-gray-800 rounded-xl text-sm text-white placeholder-gray-500 focus:outline-none focus:border-orange-500 transition-colors"
              />
            </div>
          </div>

          {stations.length > 0 && (
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                Kitchen Station (Optional)
              </label>
              <select
                value={selectedStation}
                onChange={(e) => setSelectedStation(e.target.value)}
                className="w-full px-4 py-3 bg-[#1a1a1a] border border-gray-800 rounded-xl text-sm text-white focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                <option value="">All Stations (Main Kitchen)</option>
                {stations.map((station) => (
                  <option key={station.id} value={station.id}>
                    {station.name}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            type="submit"
            disabled={isLoading}
            className="w-full py-3.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white font-extrabold rounded-xl text-sm transition-all shadow-lg shadow-orange-500/25 active:scale-98 flex items-center justify-center gap-2 mt-2"
          >
            {isLoading ? "Signing in..." : "Enter Kitchen Display"}
            <ArrowRight size={18} />
          </button>
        </form>
      </div>
    </div>
  );
}
