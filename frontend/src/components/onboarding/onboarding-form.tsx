"use client";

import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload, X, MapPin, Clock, Building2, Store } from "lucide-react";
import { useAuth } from "@/hooks/use-auth";
import api from "@/lib/api";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const TIMEZONES = [
  "Asia/Kolkata", "America/New_York", "America/Chicago", "America/Denver",
  "America/Los_Angeles", "Europe/London", "Europe/Paris", "Europe/Berlin",
  "Asia/Dubai", "Asia/Singapore", "Asia/Tokyo", "Australia/Sydney",
  "Pacific/Auckland",
];

const CURRENCIES = [
  { value: "INR", label: "₹ INR" },
  { value: "USD", label: "$ USD" },
  { value: "EUR", label: "€ EUR" },
  { value: "GBP", label: "£ GBP" },
  { value: "AED", label: "د.إ AED" },
  { value: "SGD", label: "S$ SGD" },
  { value: "JPY", label: "¥ JPY" },
  { value: "AUD", label: "A$ AUD" },
];

export function OnboardingForm() {
  const { user } = useAuth();
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    restaurant_name: "",
    restaurant_type: "",
    owner_name: user?.full_name || "",
    email: user?.email || "",
    phone: "",
    country: "",
    state: "",
    city: "",
    address: "",
    gst_number: "",
    opening_time: "09:00",
    closing_time: "22:00",
    timezone: "Asia/Kolkata",
    currency: "INR",
  });

  const updateField = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleLogoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const allowed = ["image/jpeg", "image/png", "image/webp", "image/svg+xml"];
    if (!allowed.includes(file.type)) {
      setError("Please upload a JPEG, PNG, WebP, or SVG image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setError("Logo must be smaller than 5MB.");
      return;
    }

    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
    setError("");
  };

  const removeLogo = () => {
    setLogoFile(null);
    setLogoPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const fd = new FormData();
      Object.entries(formData).forEach(([key, value]) => {
        if (value) fd.append(key, value);
      });
      if (logoFile) {
        fd.append("logo", logoFile);
      }

      await api.post("/restaurant/onboard", fd, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      router.push("/dashboard");
    } catch (err: any) {
      setError(err.response?.data?.detail || "Onboarding failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 bg-[url('/grid.svg')] bg-center py-12 px-4 relative overflow-hidden">
      {/* Background Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-orange-500/10 blur-[120px] rounded-full pointer-events-none" />

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 mb-6 group">
            <div className="w-12 h-12 bg-gradient-to-br from-orange-500 to-amber-500 rounded-xl flex items-center justify-center shadow-lg shadow-orange-500/20 group-hover:shadow-orange-500/40 transition-shadow">
              <span className="text-white font-bold text-2xl">S</span>
            </div>
            <span className="text-3xl font-bold text-white tracking-tight">
              Serv<span className="text-orange-500">iq</span>
            </span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-white tracking-tight">
            Configure Your Workspace
          </h1>
          <p className="text-gray-400 mt-3 text-lg">
            Let's set up the core details of your restaurant
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-xl text-center font-medium">
              {error}
            </div>
          )}

          {/* Section 1: Basic Info */}
          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-800 overflow-hidden">
            <div className="bg-gray-800/50 p-4 border-b border-gray-800 flex items-center gap-3">
              <div className="p-2 bg-orange-500/10 rounded-lg">
                <Store size={20} className="text-orange-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Basic Information</h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="restaurant_name" className="text-gray-300">Restaurant Name *</Label>
                <Input
                  id="restaurant_name"
                  placeholder="e.g. The Golden Spoon"
                  value={formData.restaurant_name}
                  onChange={(e) => updateField("restaurant_name", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-orange-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="restaurant_type" className="text-gray-300">Establishment Type *</Label>
                <Select
                  value={formData.restaurant_type}
                  onValueChange={(v) => v && updateField("restaurant_type", v)}
                  required
                >
                  <SelectTrigger className="bg-gray-950 border-gray-800 text-white h-11">
                    <SelectValue placeholder="Select type" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-800 text-white">
                    <SelectItem value="restaurant">Restaurant</SelectItem>
                    <SelectItem value="cafe">Café</SelectItem>
                    <SelectItem value="bar">Bar / Pub</SelectItem>
                    <SelectItem value="food_truck">Food Truck</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Logo Upload inside Basic Info */}
              <div className="md:col-span-2 mt-2">
                <Label className="text-gray-300 block mb-3">Restaurant Logo (Optional)</Label>
                <div className="flex items-start gap-6">
                  {logoPreview ? (
                    <div className="relative group">
                      <img
                        src={logoPreview}
                        alt="Logo preview"
                        className="w-28 h-28 rounded-xl object-cover border border-gray-700 bg-gray-950"
                      />
                      <button
                        type="button"
                        onClick={removeLogo}
                        className="absolute -top-3 -right-3 w-7 h-7 bg-red-500 text-white rounded-full flex items-center justify-center shadow-lg hover:bg-red-600 transition-colors opacity-0 group-hover:opacity-100"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="w-full md:w-auto px-8 py-8 border-2 border-dashed border-gray-700 rounded-xl bg-gray-950/50 hover:bg-gray-800 hover:border-orange-500/50 transition-all text-center group flex flex-col items-center justify-center min-w-[200px]"
                    >
                      <Upload size={24} className="text-gray-500 mb-3 group-hover:text-orange-400 transition-colors" />
                      <span className="text-sm font-medium text-gray-300 group-hover:text-white transition-colors">Upload Logo</span>
                      <span className="block text-xs text-gray-500 mt-1">JPEG, PNG, WebP (Max 5MB)</span>
                    </button>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/svg+xml"
                    onChange={handleLogoChange}
                    className="hidden"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Contact Details */}
          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-800 overflow-hidden">
            <div className="bg-gray-800/50 p-4 border-b border-gray-800 flex items-center gap-3">
              <div className="p-2 bg-blue-500/10 rounded-lg">
                <Building2 size={20} className="text-blue-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Owner & Contact Details</h2>
            </div>
            <div className="p-6 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="owner_name" className="text-gray-300">Owner Name *</Label>
                <Input
                  id="owner_name"
                  placeholder="John Doe"
                  value={formData.owner_name}
                  onChange={(e) => updateField("owner_name", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-blue-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="contact_email" className="text-gray-300">Business Email *</Label>
                <Input
                  id="contact_email"
                  type="email"
                  placeholder="contact@restaurant.com"
                  value={formData.email}
                  onChange={(e) => updateField("email", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-blue-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-gray-300">Business Phone *</Label>
                <Input
                  id="phone"
                  type="tel"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={(e) => updateField("phone", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-blue-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="gst_number" className="text-gray-300">Tax / GST Number (Optional)</Label>
                <Input
                  id="gst_number"
                  placeholder="e.g. 22AAAAA0000A1Z5"
                  value={formData.gst_number}
                  onChange={(e) => updateField("gst_number", e.target.value)}
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-blue-500/50 h-11"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Location */}
          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-800 overflow-hidden">
            <div className="bg-gray-800/50 p-4 border-b border-gray-800 flex items-center gap-3">
              <div className="p-2 bg-green-500/10 rounded-lg">
                <MapPin size={20} className="text-green-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Location</h2>
            </div>
            <div className="p-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-6 mb-6">
                <div className="space-y-2">
                  <Label htmlFor="country" className="text-gray-300">Country *</Label>
                  <Input
                    id="country"
                    placeholder="United States"
                    value={formData.country}
                    onChange={(e) => updateField("country", e.target.value)}
                    required
                    className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-green-500/50 h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="state" className="text-gray-300">State/Region *</Label>
                  <Input
                    id="state"
                    placeholder="New York"
                    value={formData.state}
                    onChange={(e) => updateField("state", e.target.value)}
                    required
                    className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-green-500/50 h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="city" className="text-gray-300">City *</Label>
                  <Input
                    id="city"
                    placeholder="Manhattan"
                    value={formData.city}
                    onChange={(e) => updateField("city", e.target.value)}
                    required
                    className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-green-500/50 h-11"
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="address" className="text-gray-300">Full Address *</Label>
                <Input
                  id="address"
                  placeholder="123 Broadway St, Suite 400"
                  value={formData.address}
                  onChange={(e) => updateField("address", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-green-500/50 h-11"
                />
              </div>
            </div>
          </div>

          {/* Section 4: Operations */}
          <div className="bg-gray-900/50 backdrop-blur-xl rounded-2xl shadow-xl border border-gray-800 overflow-hidden">
            <div className="bg-gray-800/50 p-4 border-b border-gray-800 flex items-center gap-3">
              <div className="p-2 bg-purple-500/10 rounded-lg">
                <Clock size={20} className="text-purple-400" />
              </div>
              <h2 className="text-lg font-semibold text-white">Operations</h2>
            </div>
            <div className="p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              <div className="space-y-2">
                <Label htmlFor="opening_time" className="text-gray-300">Opening Time *</Label>
                <Input
                  id="opening_time"
                  type="time"
                  value={formData.opening_time}
                  onChange={(e) => updateField("opening_time", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-purple-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="closing_time" className="text-gray-300">Closing Time *</Label>
                <Input
                  id="closing_time"
                  type="time"
                  value={formData.closing_time}
                  onChange={(e) => updateField("closing_time", e.target.value)}
                  required
                  className="bg-gray-950 border-gray-800 text-white placeholder:text-gray-600 focus-visible:ring-purple-500/50 h-11"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="timezone" className="text-gray-300">Timezone *</Label>
                <Select
                  value={formData.timezone}
                  onValueChange={(v) => v && updateField("timezone", v)}
                >
                  <SelectTrigger className="bg-gray-950 border-gray-800 text-white h-11">
                    <SelectValue placeholder="Select timezone" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-800 text-white">
                    {TIMEZONES.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="currency" className="text-gray-300">Currency *</Label>
                <Select
                  value={formData.currency}
                  onValueChange={(v) => v && updateField("currency", v)}
                >
                  <SelectTrigger className="bg-gray-950 border-gray-800 text-white h-11">
                    <SelectValue placeholder="Select currency" />
                  </SelectTrigger>
                  <SelectContent className="bg-gray-900 border-gray-800 text-white">
                    {CURRENCIES.map((c) => (
                      <SelectItem key={c.value} value={c.value}>
                        {c.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="pt-4 pb-12 flex justify-end">
            <Button
              type="submit"
              disabled={isLoading}
              className="w-full md:w-auto px-10 bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white h-14 rounded-xl font-medium text-lg shadow-lg shadow-orange-500/25 transition-all active:scale-[0.98]"
            >
              {isLoading ? (
                <Loader2 size={20} className="animate-spin mr-3" />
              ) : null}
              {isLoading ? "Provisioning Workspace..." : "Complete Setup & Launch Workspace"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
