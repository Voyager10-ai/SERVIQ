import { useState, useEffect } from "react";
import { X, Loader2 } from "lucide-react";
import api from "@/lib/api";
import { Table } from "@/types";

interface TableModalProps {
  isOpen: boolean;
  onClose: () => void;
  table: Table | null;
  floorId: string;
  onSuccess: () => void;
}

export function TableModal({ isOpen, onClose, table, floorId, onSuccess }: TableModalProps) {
  const [tableNumber, setTableNumber] = useState("");
  const [capacity, setCapacity] = useState<number>(4);
  const [shape, setShape] = useState<string>("Rectangle");
  const [status, setStatus] = useState<string>("Available");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (isOpen) {
      setTableNumber(table?.table_number || "");
      setCapacity(table?.capacity || 4);
      setShape(table?.shape || "Rectangle");
      setStatus(table?.status || "Available");
      setNotes(table?.notes || "");
      setError("");
    }
  }, [isOpen, table]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const payload = {
        table_number: tableNumber,
        capacity,
        shape,
        status,
        notes,
      };

      if (table) {
        await api.put(`/tables/${table.id}`, payload);
      } else {
        await api.post("/tables", {
          ...payload,
          floor_id: floorId,
          position_x: 0,
          position_y: 0,
          rotation: 0,
          width: shape === "Rectangle" ? 120 : 80,
          height: shape === "Rectangle" ? 80 : 80,
        });
      }
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Something went wrong.");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Are you sure you want to delete this table?")) return;
    
    setLoading(true);
    try {
      await api.delete(`/tables/${table!.id}`);
      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.response?.data?.detail || "Cannot delete table.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-xl w-full max-w-md shadow-2xl overflow-hidden">
        <div className="flex justify-between items-center p-4 border-b border-gray-800">
          <h2 className="text-lg font-semibold text-white">
            {table ? "Edit Table" : "Add Table"}
          </h2>
          <button onClick={onClose} className="text-gray-400 hover:text-white transition-colors">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-sm text-red-400">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Table Number / Name</label>
              <input
                type="text"
                required
                value={tableNumber}
                onChange={(e) => setTableNumber(e.target.value)}
                placeholder="e.g. 101 or T1"
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              />
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Capacity (Seats)</label>
              <input
                type="number"
                required
                min={1}
                value={capacity}
                onChange={(e) => setCapacity(parseInt(e.target.value))}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Shape</label>
              <select
                value={shape}
                onChange={(e) => setShape(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="Rectangle">Rectangle</option>
                <option value="Square">Square</option>
                <option value="Circle">Circle</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="text-sm font-medium text-gray-300">Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white focus:outline-none focus:ring-2 focus:ring-orange-500/50"
              >
                <option value="Available">Available</option>
                <option value="Occupied">Occupied</option>
                <option value="Reserved">Reserved</option>
                <option value="Cleaning Required">Cleaning Required</option>
                <option value="Disabled">Disabled</option>
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label className="text-sm font-medium text-gray-300">Notes (Optional)</label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Near window"
              className="w-full bg-gray-800 border border-gray-700 rounded-lg px-3 py-2 text-white h-16 resize-none focus:outline-none focus:ring-2 focus:ring-orange-500/50"
            />
          </div>

          <div className="flex items-center gap-3 pt-4 border-t border-gray-800">
            {table && (
              <button
                type="button"
                onClick={handleDelete}
                disabled={loading}
                className="px-4 py-2 text-sm font-medium text-red-400 bg-red-500/10 hover:bg-red-500/20 rounded-lg transition-colors mr-auto"
              >
                Delete Table
              </button>
            )}
            
            {!table && (
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-white transition-colors ml-auto"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={loading}
              className={`px-4 py-2 text-sm font-medium text-white bg-orange-500 hover:bg-orange-600 rounded-lg transition-colors flex items-center justify-center min-w-[100px] ${!table ? 'ml-auto' : ''}`}
            >
              {loading ? <Loader2 size={16} className="animate-spin" /> : "Save"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
