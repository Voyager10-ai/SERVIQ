"use client";

import { useState, useEffect } from "react";
import { X, Bot, Send, Sparkles, Loader2, Users, UtensilsCrossed, ChevronRight } from "lucide-react";
import { Dish } from "@/types";
import api from "@/lib/api";
import { DishMedia } from "@/components/menu/dish-media";

interface AIAssistantModalProps {
  token: string;
  isOpen: boolean;
  onClose: () => void;
  guestCount: number;
  restaurantName: string;
  tableNumber: string;
  onSelectDish: (dish: Dish) => void;
  initialQuery?: string;
  currency?: string;
}

interface ChatMessage {
  sender: "user" | "ai";
  text: string;
  dishes?: Dish[];
}

export function AIAssistantModal({
  token,
  isOpen,
  onClose,
  guestCount,
  restaurantName,
  tableNumber,
  onSelectDish,
  initialQuery,
  currency = "₹",
}: AIAssistantModalProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      sender: "ai",
      text: `👋 Hello! I'm your **AI Food Assistant** for Table ${tableNumber}.\n\nI can help you:\n• Understand dish ingredients & spice levels\n• Recommend group meals for ${guestCount} guests\n• Suggest budget combinations\n• Explain dietary options (Veg, Vegan, Jain)\n\nWhat would you like to explore?`,
    },
  ]);

  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);

  // Auto trigger initialQuery if passed
  useEffect(() => {
    if (isOpen && initialQuery) {
      handleSend(initialQuery);
    }
  }, [isOpen, initialQuery]);


  if (!isOpen) return null;

  const handleSend = async (queryText?: string) => {
    const textToSend = (queryText || input).trim();
    if (!textToSend || loading) return;

    const userMsg: ChatMessage = { sender: "user", text: textToSend };
    setMessages((prev) => [...prev, userMsg]);
    setInput("");
    setLoading(true);

    try {
      const res = await api.post(`/public/menu/${token}/ai-assistant`, {
        query: textToSend,
        guest_count: guestCount,
      });

      const aiMsg: ChatMessage = {
        sender: "ai",
        text: res.data.answer,
        dishes: res.data.recommended_dishes || [],
      };
      setMessages((prev) => [...prev, aiMsg]);
    } catch (err: any) {
      setMessages((prev) => [
        ...prev,
        {
          sender: "ai",
          text: "I'm having trouble fetching live menu details right now. Please ask your waiter for assistance!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const QUICK_PROMPTS = [
    `🍽️ Suggest menu for ${guestCount} guests`,
    "🔥 What is famous here?",
    "🌶️ Non-spicy options",
    "🌱 Vegan & Jain dishes",
    "🥜 Nut-free options",
    "💰 Budget meal suggestions",
  ];

  return (
    <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-center justify-center p-3 sm:p-4 animate-fade-in">
      <div className="bg-[#121212] text-white border border-gray-800/80 rounded-3xl w-full max-w-md h-[88vh] flex flex-col overflow-hidden shadow-2xl relative">
        
        {/* Header */}
        <div className="bg-gradient-to-r from-gray-900 via-black to-gray-900 p-4 border-b border-gray-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-orange-500 to-amber-500 flex items-center justify-center text-white shadow-lg shadow-orange-500/20">
              <Bot size={22} />
            </div>
            <div>
              <h3 className="font-black text-sm flex items-center gap-1.5">
                AI Food Assistant <Sparkles size={14} className="text-orange-400" />
              </h3>
              <p className="text-[10px] text-gray-400 flex items-center gap-1">
                <span>Table {tableNumber}</span> • <Users size={10} className="text-amber-400" /> {guestCount} Guests
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-gray-400 hover:text-white rounded-xl hover:bg-white/10 transition-colors"
          >
            <X size={20} />
          </button>
        </div>

        {/* Quick Suggestion Chips */}
        <div className="bg-gray-950 px-3 py-2 border-b border-gray-800/60 overflow-x-auto flex gap-2 no-scrollbar shrink-0">
          {QUICK_PROMPTS.map((prompt, idx) => (
            <button
              key={idx}
              onClick={() => handleSend(prompt)}
              disabled={loading}
              className="text-[11px] font-bold bg-gray-900 border border-gray-800 hover:border-orange-500/50 hover:text-orange-400 px-3 py-1.5 rounded-full whitespace-nowrap transition-colors shrink-0 disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>

        {/* Chat Stream Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-4 no-scrollbar">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex flex-col ${msg.sender === "user" ? "items-end" : "items-start"}`}
            >
              <div
                className={`max-w-[88%] p-3.5 rounded-2xl text-xs leading-relaxed ${
                  msg.sender === "user"
                    ? "bg-gradient-to-r from-orange-500 to-amber-500 text-white font-semibold rounded-br-none shadow-md"
                    : "bg-gray-900/90 text-gray-200 border border-gray-800/80 rounded-bl-none shadow-sm whitespace-pre-line"
                }`}
              >
                {msg.text}
              </div>

              {/* Recommended Dish Cards inside AI response */}
              {msg.dishes && msg.dishes.length > 0 && (
                <div className="mt-2.5 w-full space-y-2">
                  <p className="text-[10px] font-extrabold text-orange-400 uppercase tracking-wider px-1">
                    Click any dish for ingredients & details:
                  </p>
                  <div className="grid grid-cols-1 gap-2">
                    {msg.dishes.map((dish) => (
                      <div
                        key={dish.id}
                        onClick={() => onSelectDish(dish)}
                        className="bg-black/80 border border-gray-800 hover:border-orange-500/50 p-2.5 rounded-2xl flex items-center justify-between cursor-pointer transition-all hover:scale-[1.01]"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-gray-900 border border-gray-800 overflow-hidden shrink-0">
                            <DishMedia src={dish.image} alt={dish.name} className="w-full h-full object-cover" />
                          </div>
                          <div className="truncate">
                            <h5 className="text-xs font-bold text-white truncate">{dish.name}</h5>
                            <p className="text-[10px] text-gray-400">{dish.portion_size} • {dish.spice_level}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-1 shrink-0 pl-2">
                          <span className="text-xs font-black text-orange-400">{currency}{dish.price}</span>
                          <ChevronRight size={16} className="text-gray-500" />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ))}

          {loading && (
            <div className="flex items-center gap-2 text-xs text-orange-400 font-bold bg-gray-900/60 p-3 rounded-2xl border border-gray-800 max-w-[70%]">
              <Loader2 size={16} className="animate-spin text-orange-500" />
              <span>Analyzing menu & ingredients...</span>
            </div>
          )}
        </div>

        {/* Input Bar */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleSend();
          }}
          className="p-3 bg-gray-950 border-t border-gray-800 flex items-center gap-2 shrink-0"
        >
          <input
            type="text"
            placeholder="Ask about dishes, spice, recommendations..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            disabled={loading}
            className="flex-1 bg-gray-900 border border-gray-800 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder:text-gray-500 outline-none focus:border-orange-500 transition-colors"
          />
          <button
            type="submit"
            disabled={!input.trim() || loading}
            className="p-2.5 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 disabled:opacity-40 text-white rounded-xl font-bold shadow-md transition-transform active:scale-95"
          >
            <Send size={16} />
          </button>
        </form>

      </div>
    </div>
  );
}
