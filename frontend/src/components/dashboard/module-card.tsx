import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";

interface ModuleCardProps {
  title: string;
  description: string;
  icon: LucideIcon;
  gradient: string;
  status: "coming_soon" | "active";
}

export function ModuleCard({ title, description, icon: Icon, gradient, status }: ModuleCardProps) {
  return (
    <div className="group relative bg-gray-800/50 border border-gray-700/50 rounded-2xl p-6 hover:bg-gray-800 hover:border-gray-600 transition-all duration-300 hover:-translate-y-1 hover:shadow-xl hover:shadow-black/20">
      <div className="flex items-start justify-between mb-4">
        <div className={`w-12 h-12 rounded-xl bg-gradient-to-br ${gradient} flex items-center justify-center group-hover:scale-110 transition-transform duration-300`}>
          <Icon size={24} className="text-white" />
        </div>
        <Badge
          variant="outline"
          className={`text-[10px] ${
            status === "active"
              ? "border-green-500/30 text-green-400 bg-green-500/10"
              : "border-orange-500/30 text-orange-400 bg-orange-500/10"
          }`}
        >
          {status === "active" ? "Active" : "Coming Soon"}
        </Badge>
      </div>

      <h3 className="text-white font-semibold mb-1">{title}</h3>
      <p className="text-sm text-gray-400 leading-relaxed">{description}</p>

      {status === "coming_soon" && (
        <div className="mt-4 w-full h-1 bg-gray-700 rounded-full overflow-hidden">
          <div className="h-full w-1/4 bg-gradient-to-r from-orange-500 to-amber-500 rounded-full" />
        </div>
      )}
    </div>
  );
}
