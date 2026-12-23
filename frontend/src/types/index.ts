export interface User {
  id: string;
  full_name: string;
  email: string;
  is_active: boolean;
  has_onboarded: boolean;
  created_at: string;
  role?: string;
  employee_id?: string | null;
  restaurant_id?: string | null;
  kitchen_station_id?: string | null;
}

export interface TokenResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface Restaurant {
  id: string;
  user_id: string;
  restaurant_name: string;
  restaurant_type: string;
  owner_name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  address: string;
  gst_number: string | null;
  logo_url: string | null;
  opening_time: string;
  closing_time: string;
  timezone: string;
  currency: string;
  operating_status?: string;
  created_at: string;
  updated_at: string;
}

export interface RegisterData {
  full_name: string;
  email: string;
  password: string;
}

export interface LoginData {
  email: string;
  password: string;
}

export interface ForgotPasswordData {
  email: string;
}

export interface ResetPasswordData {
  token: string;
  new_password: string;
}

export interface OnboardingData {
  restaurant_name: string;
  restaurant_type: string;
  owner_name: string;
  email: string;
  phone: string;
  country: string;
  state: string;
  city: string;
  address: string;
  gst_number?: string;
  opening_time: string;
  closing_time: string;
  timezone: string;
  currency: string;
  logo?: File;
}

export interface DashboardModule {
  id: string;
  title: string;
  description: string;
  icon: string;
  status: "coming_soon" | "active";
}

export interface ApiError {
  detail: string;
}

export interface Floor {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Table {
  id: string;
  restaurant_id: string;
  floor_id: string;
  table_number: string;
  capacity: number;
  shape: string;
  status: "Available" | "Occupied" | "Waiting for Order" | "Order Confirmed" | "Preparing" | "Ready" | "Served" | "Dining" | "Bill Requested" | "Billing In Progress" | "Cleaning Required" | "Cleaning" | "Reserved" | "Disabled" | string;
  notes: string | null;
  qr_token: string;
  position_x: number;
  position_y: number;
  rotation: number;
  width: number;
  height: number;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  image: string | null;
  display_order: number;
  is_active: boolean;
  status?: string;
  created_at: string;
  updated_at: string;
  dish_count?: number;
}

export interface DishImage {
  id: string;
  dish_id: string;
  image_url: string;
  display_order: number;
}

export interface DishIngredient {
  id?: string;
  ingredient_name: string;
  quantity?: string | null;
}

export interface Nutrition {
  id?: string;
  calories?: number | null;
  protein?: number | null;
  carbs?: number | null;
  fat?: number | null;
  fiber?: number | null;
  sugar?: number | null;
  sodium?: number | null;
  allergens?: string[] | null;
}

export type DishType = "Veg" | "Non Veg" | "Vegan" | "Jain" | "Egg";
export type SpiceLevel = "Mild" | "Medium" | "Hot" | "Very Hot";
export type PortionSize = "Single" | "Half" | "Full" | "Family";
export type AvailabilityType = "Available" | "Out of Stock" | "Lunch Only" | "Dinner Only" | "Weekends Only" | "Unavailable" | "Custom Schedule";
export type DishStatus = "Published" | "Draft" | "Hidden";

export interface Dish {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  short_description: string | null;
  full_description: string | null;
  price: number;
  discount_price: number | null;
  image: string | null;
  dish_type: DishType;
  spice_level: SpiceLevel;
  portion_size: PortionSize;
  serves: string;
  preparation_notes: string | null;
  availability: AvailabilityType;
  is_available?: boolean;
  is_active: boolean;
  status: DishStatus;
  chef_special: boolean;
  best_seller: boolean;
  trending: boolean;
  recommended: boolean;
  new_arrival: boolean;
  display_priority: number;
  created_at: string;
  updated_at: string;
  images: DishImage[];
  ingredients: DishIngredient[];
  nutrition: Nutrition | null;
  pairing_dish_ids: string[];
}

export interface ComboItem {
  id?: string;
  combo_id?: string;
  dish_id: string;
  quantity: number;
  dish_name?: string;
  dish_price?: number;
  dish_image?: string;
}

export interface Combo {
  id: string;
  restaurant_id: string;
  name: string;
  description: string | null;
  price: number;
  image: string | null;
  availability?: string;
  display_order?: number;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  items: ComboItem[];
}

export type OrderStatus =
  | "Available"
  | "Occupied"
  | "Waiting for Order"
  | "Order Confirmed"
  | "Accepted"
  | "Preparing"
  | "Ready"
  | "Serving"
  | "Dining"
  | "Bill Requested"
  | "Billing In Progress"
  | "Completed"
  | "Cleaning Required"
  | "Cancelled"
  | string;

export type OrderItemStatus = "Pending" | "Preparing" | "Ready" | "Served" | "Cancelled";
export type OrderPriority = "normal" | "high" | "urgent";

export interface KitchenStation {
  id: string;
  restaurant_id: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface OrderItem {
  id: string;
  dish_id: string;
  dish_name: string;
  dish_type?: string;
  dish_image?: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  special_instructions?: string | null;
  status?: OrderItemStatus;
  station_id?: string | null;
  station_name?: string | null;
}

export interface OrderTimeline {
  id: string;
  status: string;
  event_note: string | null;
  timestamp: string;
}

export interface Order {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_id?: string | null;
  table_number: string;
  floor_name: string;
  waiter_id: string | null;
  waiter_name: string;
  order_number?: number;
  guest_count?: number;
  priority?: OrderPriority;
  status: OrderStatus;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  notes?: string | null;
  confirmed_at?: string | null;
  accepted_at?: string | null;
  preparation_started_at?: string | null;
  ready_at?: string | null;
  served_at?: string | null;
  completed_at?: string | null;
  cancelled_at?: string | null;
  cancellation_reason?: string | null;
  created_at: string;
  updated_at: string;
  items: OrderItem[];
  timeline: OrderTimeline[];
}

export interface TableSession {
  id: string;
  restaurant_id: string;
  table_id: string;
  session_number: number;
  status: "OPEN" | "DINING" | "BILL_REQUESTED" | "BILL_PAID" | "CLOSED";
  guest_count: number;
  waiter_id?: string | null;
  started_at: string;
  closed_at?: string | null;
  orders_count?: number;
}

export interface AppNotification {
  id: string;
  restaurant_id: string;
  user_id?: string | null;
  role_target: "waiter" | "kitchen" | "manager" | "all";
  type: string;
  title: string;
  message: string;
  is_read: boolean;
  order_id?: string | null;
  table_id?: string | null;
  created_at: string;
}

export interface OperationalAlert {
  id: string;
  restaurant_id: string;
  type: string;
  priority: "INFO" | "ATTENTION" | "WARNING" | "CRITICAL";
  title: string;
  message: string;
  related_table_id?: string | null;
  table_number?: string | null;
  related_order_id?: string | null;
  order_number?: number | null;
  related_user_id?: string | null;
  user_name?: string | null;
  is_read: boolean;
  is_resolved: boolean;
  created_at: string;
  resolved_at?: string | null;
}

export interface StaffWorkload {
  id: string;
  name: string;
  role: string;
  employee_id: string;
  status: "OFFLINE" | "AVAILABLE" | "ON_DUTY" | "ON_BREAK" | "BUSY" | "OFF_SHIFT";
  break_requested: boolean;
  active_tables_count: number;
  active_orders_count: number;
  assigned_tables: { id: string; table_number: string; status: string }[];
}

export interface KitchenStationStatus {
  id: string;
  name: string;
  description?: string | null;
  is_active: boolean;
  is_disabled: boolean;
  disabled_reason?: string | null;
  active_orders_count: number;
  preparing_items_count: number;
  ready_items_count: number;
}

export interface ManagerDashboardFull {
  operating_status: "OPEN" | "BUSY" | "PAUSED" | "CLOSED";
  timestamp: string;
  metrics: {
    total_tables: number;
    active_tables: number;
    available_tables: number;
    active_orders: number;
    preparing: number;
    ready: number;
    bill_requests: number;
    cleaning_required: number;
    cleaning_in_progress: number;
    delayed_orders_count: number;
    unresolved_alerts_count: number;
  };
  delayed_orders: any[];
  kitchen_stations: KitchenStationStatus[];
  staff: StaffWorkload[];
  alerts: OperationalAlert[];
  active_orders: Order[];
  tables: {
    id: string;
    table_number: string;
    capacity: number;
    status: string;
    waiter_id?: string | null;
    waiter_name: string;
    active_session?: string | null;
  }[];
  audit_trail: any[];
}

export interface BillItem {
  id: string;
  bill_id: string;
  order_id: string;
  order_item_id: string;
  dish_id: string;
  dish_name_snapshot: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  discount_amount: number;
  taxable_amount: number;
  tax_amount: number;
  total_amount: number;
}

export interface TaxBreakdownItem {
  id?: string;
  name: string;
  rate: number;
  type: string;
  amount: number;
}

export interface Bill {
  id: string;
  restaurant_id: string;
  branch_id?: string | null;
  table_id: string;
  table_number?: string;
  session_id: string;
  bill_number: string;
  subtotal: number;
  discount_type: "NONE" | "PERCENTAGE" | "FIXED_AMOUNT";
  discount_value: number;
  discount_amount: number;
  discount_reason?: string | null;
  service_charge_rate: number;
  service_charge_amount: number;
  taxable_amount: number;
  tax_rate: number;
  tax_amount: number;
  tax_breakdown?: TaxBreakdownItem[] | null;
  rounding_amount: number;
  grand_total: number;
  currency: string;
  status: "DRAFT" | "GENERATED" | "PAYMENT_PENDING" | "PARTIALLY_PAID" | "PAID" | "CANCELLED" | "REFUNDED";
  cancellation_reason?: string | null;
  version: number;
  created_by?: string | null;
  created_by_name?: string;
  created_at: string;
  updated_at: string;
  items: BillItem[];
}

export interface TaxSetting {
  id: string;
  restaurant_id: string;
  name: string;
  rate: number;
  tax_type: string;
  is_active: boolean;
}

export interface BillPreviewData {
  session_id: string;
  session_number: number;
  table_number: string;
  guest_count: number;
  waiter_name: string;
  currency: string;
  subtotal: number;
  discount_type: string;
  discount_value: number;
  discount_amount: number;
  discount_reason?: string | null;
  service_charge_rate: number;
  service_charge_amount: number;
  taxable_amount: number;
  tax_rate: number;
  tax_amount: number;
  tax_breakdown: TaxBreakdownItem[];
  rounding_amount: number;
  grand_total: number;
  unresolved_orders: { order_id: string; order_number: number; status: string; reason: string }[];
  items: {
    order_id: string;
    order_item_id: string;
    dish_id: string;
    dish_name_snapshot: string;
    quantity: number;
    unit_price: number;
    subtotal: number;
  }[];
}

export interface Payment {
  id: string;
  restaurant_id: string;
  branch_id?: string | null;
  bill_id: string;
  bill_number?: string;
  table_number?: string;
  session_id: string;
  payment_reference: string;
  payment_method: "UPI" | "CASH" | "CARD";
  amount: number;
  currency: string;
  status: "PENDING" | "PROCESSING" | "SUCCESS" | "FAILED" | "CANCELLED" | "REFUNDED";
  provider: string;
  provider_transaction_id?: string | null;
  failure_reason?: string | null;
  cash_received?: number | null;
  change_given?: number | null;
  created_by?: string | null;
  created_by_name?: string;
  created_at: string;
  completed_at?: string | null;
}

export interface PaymentSummaryMetrics {
  total_payments_today: number;
  successful_count: number;
  pending_count: number;
  failed_count: number;
  upi_total: number;
  cash_total: number;
  card_total: number;
}



