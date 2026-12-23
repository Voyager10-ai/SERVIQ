import { useState, useRef, useEffect } from "react";
import { Table, Floor } from "@/types";
import api from "@/lib/api";
import { QrCode, RotateCw, Edit2, Move, Receipt, Users, Clock, CheckCircle2 } from "lucide-react";
import Link from "next/link";

interface FloorEditorProps {
  floor: Floor;
  tables: Table[];
  onUpdateTable: (table: Table) => void;
  onEditTable: (table: Table) => void;
  onBillTable: (table: Table) => void;
}

export function FloorEditor({ floor, tables, onUpdateTable, onEditTable, onBillTable }: FloorEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [dragOffset, setDragOffset] = useState({ x: 0, y: 0 });
  const [localTables, setLocalTables] = useState<Table[]>(tables);

  useEffect(() => {
    setLocalTables(tables);
  }, [tables]);

  const handleMouseDown = (e: React.MouseEvent, table: Table) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    
    setSelectedId(table.id);
    const rect = (e.target as HTMLElement).getBoundingClientRect();
    setDragOffset({ x: e.clientX - rect.left, y: e.clientY - rect.top });
    setDraggingId(table.id);
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (!draggingId || !containerRef.current) return;
    const containerRect = containerRef.current.getBoundingClientRect();
    
    let newX = Math.round((e.clientX - containerRect.left - dragOffset.x) / 10) * 10;
    let newY = Math.round((e.clientY - containerRect.top - dragOffset.y) / 10) * 10;
    
    newX = Math.max(20, newX);
    newY = Math.max(20, newY);

    setLocalTables(prev => 
      prev.map(t => t.id === draggingId ? { ...t, position_x: newX, position_y: newY } : t)
    );
  };

  const handleMouseUp = async () => {
    if (draggingId) {
      const movedTable = localTables.find(t => t.id === draggingId);
      if (movedTable) {
        try {
          await api.put(`/tables/${movedTable.id}`, {
            position_x: movedTable.position_x,
            position_y: movedTable.position_y,
          });
          onUpdateTable(movedTable);
        } catch (error) {
          console.error("Failed to save position", error);
        }
      }
      setDraggingId(null);
    }
  };

  const handleRotate = async (table: Table) => {
    const newRotation = (table.rotation + 45) % 360;
    const updated = { ...table, rotation: newRotation };
    setLocalTables(prev => prev.map(t => t.id === table.id ? updated : t));
    
    try {
      await api.put(`/tables/${table.id}`, { rotation: newRotation });
      onUpdateTable(updated);
    } catch (error) {
      console.error("Failed to save rotation", error);
    }
  };

  const handleStatusChange = async (table: Table, newStatus: string) => {
    const updated = { ...table, status: newStatus as any };
    setLocalTables(prev => prev.map(t => t.id === table.id ? updated : t));
    try {
      await api.patch(`/tables/${table.id}/status`, { status: newStatus });
      onUpdateTable(updated);
    } catch (error) {
      console.error("Failed to change status", error);
    }
  };

  const getStatusStyles = (status: string) => {
    switch (status) {
      case "Available":
        return {
          bg: "bg-emerald-600 border-emerald-500 text-white shadow-emerald-500/30",
          badge: "bg-emerald-100 text-emerald-950 border-emerald-300",
          chair: "bg-emerald-700 border-emerald-500",
          priceTag: "Available"
        };
      case "Occupied":
        return {
          bg: "bg-amber-600 border-amber-500 text-white shadow-amber-500/30",
          badge: "bg-red-100 text-red-950 border-red-300 font-black",
          chair: "bg-amber-700 border-amber-500",
          priceTag: "Bill: ₹805"
        };
      case "Cleaning Required":
        return {
          bg: "bg-yellow-600 border-yellow-500 text-white shadow-yellow-500/30",
          badge: "bg-yellow-100 text-yellow-950 border-yellow-300",
          chair: "bg-yellow-700 border-yellow-500",
          priceTag: "Cleaning"
        };
      case "Reserved":
        return {
          bg: "bg-blue-600 border-blue-500 text-white shadow-blue-500/30",
          badge: "bg-blue-100 text-blue-950 border-blue-300",
          chair: "bg-blue-700 border-blue-500",
          priceTag: "Reserved 8PM"
        };
      default:
        return {
          bg: "bg-gray-600 border-gray-500 text-white",
          badge: "bg-gray-100 text-gray-800",
          chair: "bg-gray-700 border-gray-600",
          priceTag: "Disabled"
        };
    }
  };

  const renderChairs = (capacity: number, shape: string, style: ReturnType<typeof getStatusStyles>) => {
    const chairsCount = Math.min(capacity || 4, 8);
    const chairs = [];
    
    // Top chairs
    for (let i = 0; i < Math.ceil(chairsCount / 2); i++) {
      chairs.push(
        <div 
          key={`top-${i}`} 
          className={`absolute -top-3 w-5 h-3 rounded-t-md border shadow-sm ${style.chair}`} 
          style={{ left: `${20 + i * 26}%` }} 
        />
      );
    }
    // Bottom chairs
    for (let i = 0; i < Math.floor(chairsCount / 2); i++) {
      chairs.push(
        <div 
          key={`bot-${i}`} 
          className={`absolute -bottom-3 w-5 h-3 rounded-b-md border shadow-sm ${style.chair}`} 
          style={{ left: `${20 + i * 26}%` }} 
        />
      );
    }
    return chairs;
  };

  return (
    <div 
      className="w-full h-full min-h-[650px] relative rounded-3xl bg-[radial-gradient(#e5e7eb_1px,transparent_1px)] [background-size:16px_16px] bg-slate-50/80 p-4 border border-gray-200"
      ref={containerRef}
      onMouseMove={handleMouseMove}
      onMouseUp={handleMouseUp}
      onMouseLeave={handleMouseUp}
      onClick={() => setSelectedId(null)}
    >
      {localTables.map((table) => {
        const isSelected = selectedId === table.id;
        const style = getStatusStyles(table.status);

        return (
          <div
            key={table.id}
            onMouseDown={(e) => handleMouseDown(e, table)}
            style={{
              left: `${table.position_x}px`,
              top: `${table.position_y}px`,
              width: `${Math.max(table.width, 110)}px`,
              height: `${Math.max(table.height, 90)}px`,
              transform: `rotate(${table.rotation}deg)`,
              zIndex: isSelected || draggingId === table.id ? 50 : 10,
            }}
            className={`absolute flex flex-col items-center justify-between p-2 rounded-2xl border-2 shadow-xl cursor-grab active:cursor-grabbing transition-transform group ${style.bg} ${
              isSelected ? "ring-4 ring-orange-500/60 scale-[1.02]" : ""
            } ${draggingId === table.id ? "opacity-90 scale-105" : ""}`}
          >
            {/* Visual Wooden Dining Chairs surrounding table */}
            {renderChairs(table.capacity, table.shape, style)}

            {/* Top Bar: Table Number + Capacity */}
            <div className="w-full flex items-center justify-between pointer-events-none select-none">
              <span className="text-xs font-black px-2 py-0.5 rounded-lg bg-black/30 backdrop-blur-sm text-white">
                {table.table_number}
              </span>
              <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-lg bg-black/20 text-white/90 flex items-center gap-1">
                <Users size={10} /> {table.capacity}
              </span>
            </div>

            {/* Center: Real Status Tag / Running Bill */}
            <div className="pointer-events-none select-none text-center my-auto">
              <p className="text-xs font-black tracking-tight drop-shadow-sm">
                {style.priceTag}
              </p>
              <p className="text-[9px] font-bold opacity-80 uppercase tracking-wider">
                {table.status}
              </p>
            </div>

            {/* Bottom Bar: Action Trigger Pill */}
            <div className="w-full flex justify-center pointer-events-none">
              <span className="text-[9px] font-extrabold px-2 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white">
                Click to Manage
              </span>
            </div>

            {/* Action Popup (Visible when table is clicked) */}
            {isSelected && !draggingId && (
              <div 
                className="absolute -top-14 left-1/2 -translate-x-1/2 bg-gray-950 text-white border border-gray-800 rounded-2xl shadow-2xl flex items-center p-1.5 gap-1.5 z-50 animate-card-pop"
                style={{ transform: `translateX(-50%) rotate(${-table.rotation}deg)` }}
                onMouseDown={(e) => e.stopPropagation()}
              >
                {/* Bill & Settle Button */}
                <button 
                  onClick={() => onBillTable(table)}
                  className="px-3 py-1.5 bg-[#2ec4b6] hover:bg-[#2ec4b6]/90 text-black font-extrabold rounded-xl text-xs flex items-center gap-1.5 shadow-md hover:scale-105"
                  title="Bill Table & Settle Payment"
                >
                  <Receipt size={14} /> Bill & Settle
                </button>

                {/* Status Toggle Dropdown */}
                <select
                  value={table.status}
                  onChange={(e) => handleStatusChange(table, e.target.value)}
                  className="bg-gray-900 text-white border border-gray-800 rounded-xl px-2 py-1 text-[11px] font-bold outline-none cursor-pointer"
                >
                  <option value="Available">Available</option>
                  <option value="Occupied">Occupied</option>
                  <option value="Cleaning Required">Cleaning</option>
                  <option value="Reserved">Reserved</option>
                </select>

                <button 
                  onClick={() => onEditTable(table)}
                  className="p-1.5 hover:bg-gray-800 text-gray-400 hover:text-white rounded-xl transition-colors"
                  title="Edit Table Details"
                >
                  <Edit2 size={14} />
                </button>
                
                <button 
                  onClick={() => handleRotate(table)}
                  className="p-1.5 hover:bg-gray-800 text-gray-400 hover:text-white rounded-xl transition-colors"
                  title="Rotate 45°"
                >
                  <RotateCw size={14} />
                </button>

                <Link
                  href={`/dashboard/tables/qr/${table.id}`}
                  className="p-1.5 hover:bg-gray-800 text-gray-400 hover:text-orange-400 rounded-xl transition-colors"
                  title="View / Print QR Code"
                >
                  <QrCode size={14} />
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
