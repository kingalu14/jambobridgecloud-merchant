"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from "react";
import Link from "next/link";
import {
  Copy,
  CircleDot,
  CreditCard,
  Download,
  Eye,
  FileText,
  Mail,
  Printer,
  RefreshCw,
  Search,
  ShoppingCart,
  Truck,
  X,
} from "lucide-react";
import Swal from "sweetalert2";
import { apiFetch } from "../api/client";
import { getMediaUrl } from "../api/proxy/media";
import { languageConfig } from "../i18n/config";
import { useLanguage } from "../i18n/LanguageProvider";

type Order = {
  id: string;
  order_uuid: string;
  orderReference: string;
  status?: OrderStatus;
  createdAt?: string;
  paymentDueAt?: string | null;
  paymentDiscountPercent?: number | null;
  paymentDiscountDays?: number | null;
  customerId: string;
  storeId: string;
  channelId: string;
  currency: string | null;
  order_total: number;
  paymentTermId?: string | null;
  shippingAddressId?: string | null;
  invoiceAddressId?: string | null;
  purchase_order_number?: string | null;
  requested_delivery_date?: string | null;
  customer?: { id: string; name: string; email: string };
  shippingAddress?: PurchaseOrderAddress | null;
  store?: { id: string; name: string };
  channel?: { id: string; name: string };
  _count?: { items: number };
};

type SupplierShipmentRequest = {
  id: string;
  requestNumber: string;
  round: number;
  status: "OPEN" | "AWARDED" | "CANCELLED" | "EXPIRED";
  packages: Array<{
    packageNumber: string;
    grossWeight: number | string;
    weightUnit: string;
    length: number | string;
    width: number | string;
    height: number | string;
    dimensionUnit: string;
    notes: string | null;
  }>;
};

type ShipmentWorkflow = {
  shipmentReadyAt: string | null;
  request: SupplierShipmentRequest | null;
};

type SupplierShippingDocument = {
  id: string;
  shipmentId: string;
  type: string;
  versionNumber: number;
  status:
    | "PENDING_SUPPLIER_REVIEW"
    | "SUPPLIER_CONFIRMED"
    | "UPLOADED"
    | "SUPERSEDED";
  source: "GENERATED" | "UPLOADED";
  filename: string;
  mimetype: string;
  size: number;
  supplierConfirmedAt: string | null;
  createdAt: string;
};

type ShipmentRequestPackageDraft = {
  packageNumber: string;
  grossWeight: string;
  weightUnit: string;
  length: string;
  width: string;
  height: string;
  dimensionUnit: string;
  notes: string;
};

function newShipmentPackage(packageNumber = "1"): ShipmentRequestPackageDraft {
  return {
    packageNumber,
    grossWeight: "",
    weightUnit: "kg",
    length: "",
    width: "",
    height: "",
    dimensionUnit: "cm",
    notes: "",
  };
}

function shipmentPackageDraft(
  item: SupplierShipmentRequest["packages"][number],
): ShipmentRequestPackageDraft {
  return {
    packageNumber: item.packageNumber,
    grossWeight: String(item.grossWeight),
    weightUnit: item.weightUnit,
    length: String(item.length),
    width: String(item.width),
    height: String(item.height),
    dimensionUnit: item.dimensionUnit,
    notes: item.notes ?? "",
  };
}

type OrderSettlement = {
  status: "AWAITING_PAYMENT" | "READY_FOR_RECONCILIATION" | "RECONCILED";
  expectedAmount: number | string;
  currency: string | null;
  externalReference: string | null;
  reconciliationNotes: string | null;
  reconciledAt: string | null;
};

type OrderStatus =
  "NEW" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "COMPLETED" | "CANCELLED";

type OrderDatePreset =
  "ALL" | "TODAY" | "LAST_7_DAYS" | "LAST_30_DAYS" | "THIS_MONTH" | "CUSTOM";

const ORDER_STATUS_TRANSLATION_KEYS: Record<OrderStatus, string> = {
  NEW: "orderStatusPending",
  PROCESSING: "orderStatusProcessing",
  SHIPPED: "orderStatusShipped",
  DELIVERED: "orderStatusDelivered",
  COMPLETED: "orderStatusCompleted",
  CANCELLED: "orderStatusCancelled",
};

const SHIPMENT_REQUEST_STATUS_TRANSLATION_KEYS: Record<
  SupplierShipmentRequest["status"],
  string
> = {
  OPEN: "requestStatusOpen",
  AWARDED: "requestStatusAwarded",
  CANCELLED: "requestStatusCancelled",
  EXPIRED: "requestStatusExpired",
};

const PAYMENT_STATUS_TRANSLATION_KEYS: Record<PaymentStatus, string> = {
  Paid: "paymentStatusPaid",
  "Partially paid": "paymentStatusPartiallyPaid",
  Pending: "paymentStatusPending",
  Unavailable: "paymentStatusUnavailable",
};

const NEXT_ORDER_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  NEW: ["PROCESSING", "CANCELLED"],
  PROCESSING: ["CANCELLED"],
  SHIPPED: [],
  DELIVERED: ["COMPLETED"],
  COMPLETED: [],
  CANCELLED: [],
};

const ORDER_STATUSES: OrderStatus[] = [
  "NEW",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "COMPLETED",
  "CANCELLED",
];

type OrderItem = {
  id: string;
  product_sku: string;
  product_name?: string | null;
  quantity: number;
  price: number;
};

type OrderPaymentRecord = {
  id: string;
  amount: number;
  discountAmount: number;
  paidAt: string;
  method: string;
  reference: string | null;
  notes: string | null;
};

type CustomerOrderSummary = {
  orderCount: number;
  totalSpendByCurrency: Array<{
    currency: string | null;
    totalSpend: number;
  }>;
};

type CompanyRevenueSummary = {
  revenueByCurrency: Array<{
    currency: string | null;
    revenue: number;
  }>;
};

type PaymentStatus = "Paid" | "Partially paid" | "Pending" | "Unavailable";

const PAYMENT_STATUS_CLASSES: Record<PaymentStatus, string> = {
  Paid: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "Partially paid": "bg-blue-50 text-blue-700 ring-blue-200",
  Pending: "bg-amber-50 text-amber-700 ring-amber-200",
  Unavailable: "bg-slate-100 text-slate-600 ring-slate-200",
};

type OrderFulfillment = {
  id: string;
  shipping_method: string;
  shipping_tracking_code: string | null;
  channelCourier?: {
    custom_name?: string | null;
    courier?: { name?: string | null } | null;
  } | null;
  shippedAt?: string | null;
  deliveredAt?: string | null;
};

type OrderDocumentKind = "order" | "invoice" | "packing-list";

type OrderTimelineEvent = {
  id: string;
  title: string;
  date: string | null;
  detail?: string;
  icon: "placed" | "payment" | "shipped" | "status";
};

type PurchaseOrderParty = {
  id?: string;
  company_uuid?: string;
  name?: string | null;
  email?: string | null;
  website?: string | null;
  taxId?: string | null;
  vatNumber?: string | null;
  logoMediaId?: string | null;
  supplierCity?: string | null;
  supplierCountry?: string | null;
};

type PurchaseOrderAddress = {
  id?: string;
  name?: string | null;
  address_line_one?: string | null;
  address_line_two?: string | null;
  city?: string | null;
  region?: string | null;
  postalCode?: string | null;
  country?: string | null;
  phone?: string | null;
};

type PurchaseOrderPaymentTerm = {
  name?: string | null;
  netDays?: number | null;
};

type PurchaseOrderApproval = {
  status: "PENDING" | "APPROVED" | "REJECTED";
  decidedAt?: string | null;
  approver?: { firstName?: string; lastName?: string };
};

const PAGE_SIZE = 50;

function errorMessage(error: unknown) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (error as { response?: { data?: { message?: string } } })
      .response;
    if (response?.data?.message) return response.data.message;
  }
  return error instanceof Error ? error.message : "Unable to load orders.";
}

function formatAmount(value: number, currency: string | null) {
  const amount = Number(value || 0);
  if (currency) {
    try {
      return new Intl.NumberFormat(undefined, {
        style: "currency",
        currency,
        maximumFractionDigits: 2,
      }).format(amount);
    } catch {
      return `${currency} ${amount.toLocaleString(undefined, { maximumFractionDigits: 2 })}`;
    }
  }
  return amount.toLocaleString(undefined, { maximumFractionDigits: 2 });
}

function formatPaymentMethod(method: string) {
  return method
    .replace(/[_-]+/g, " ")
    .toLowerCase()
    .replace(/\b[a-z]/g, (letter) => letter.toUpperCase());
}

function dateInputValue(date: Date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function escapeHtml(value: string | number | null | undefined) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function orderStatusClasses(status: OrderStatus) {
  switch (status) {
    case "NEW":
      return "bg-amber-100 text-amber-800";
    case "PROCESSING":
      return "bg-orange-100 text-orange-800";
    case "SHIPPED":
      return "bg-violet-100 text-violet-800";
    case "DELIVERED":
    case "COMPLETED":
      return "bg-emerald-100 text-emerald-800";
    case "CANCELLED":
      return "bg-red-100 text-red-700";
  }
}

function displayOrderReference(order: Order) {
  return order.orderReference;
}

function csvCell(value: string | number | null | undefined) {
  let text = String(value ?? "");
  if (typeof value === "string" && /^[=+\-@]/.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
}

export default function OrdersPage() {
  const { t, language } = useLanguage();
  const orderStatusLabel = (status: OrderStatus) =>
    t(ORDER_STATUS_TRANSLATION_KEYS[status]);
  const formatDateTime = (value: string | Date) =>
    new Intl.DateTimeFormat(languageConfig[language].tag, {
      dateStyle: "medium",
      timeStyle: "short",
    }).format(new Date(value));
  const formatDate = (value: string | Date) =>
    new Intl.DateTimeFormat(languageConfig[language].tag, {
      dateStyle: "medium",
    }).format(new Date(value));
  const [orders, setOrders] = useState<Order[]>([]);
  const ordersRef = useRef<Order[]>([]);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<OrderStatus | "ALL">("ALL");
  const [storeFilter, setStoreFilter] = useState("ALL");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [datePreset, setDatePreset] = useState<OrderDatePreset>("ALL");
  const [loading, setLoading] = useState(true);
  const [revenueLoading, setRevenueLoading] = useState(true);
  const [revenueSummary, setRevenueSummary] =
    useState<CompanyRevenueSummary | null>(null);
  const [revenueError, setRevenueError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [printError, setPrintError] = useState<string | null>(null);
  const [printingOrderId, setPrintingOrderId] = useState<string | null>(null);
  const [updatingStatusOrderId, setUpdatingStatusOrderId] = useState<
    string | null
  >(null);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [selectedOrderItems, setSelectedOrderItems] = useState<OrderItem[]>([]);
  const [selectedOrderPayments, setSelectedOrderPayments] = useState<
    OrderPaymentRecord[]
  >([]);
  const [customerOrderSummary, setCustomerOrderSummary] =
    useState<CustomerOrderSummary | null>(null);
  const [selectedOrderFulfillments, setSelectedOrderFulfillments] = useState<
    OrderFulfillment[]
  >([]);
  const [supplierTradeOrigin, setSupplierTradeOrigin] = useState<{
    city?: string | null;
    country?: string | null;
  } | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [detailsError, setDetailsError] = useState<string | null>(null);
  const [paymentsError, setPaymentsError] = useState<string | null>(null);
  const [customerOrderSummaryError, setCustomerOrderSummaryError] = useState<
    string | null
  >(null);
  const [fulfillmentsError, setFulfillmentsError] = useState<string | null>(
    null,
  );
  const [supplierProfileError, setSupplierProfileError] = useState<
    string | null
  >(null);
  const [copiedOrderId, setCopiedOrderId] = useState<string | null>(null);
  const [copiedOrderLinkId, setCopiedOrderLinkId] = useState<string | null>(
    null,
  );
  const [actionError, setActionError] = useState<string | null>(null);
  const [readyForPickupOrderIds, setReadyForPickupOrderIds] = useState<
    Set<string>
  >(() => new Set());
  const [markingOrderReadyForPickupId, setMarkingOrderReadyForPickupId] =
    useState<string | null>(null);
  const [shipmentWorkflow, setShipmentWorkflow] =
    useState<ShipmentWorkflow | null>(null);
  const [shipmentWorkflowOrderId, setShipmentWorkflowOrderId] = useState<
    string | null
  >(null);
  const [shipmentWorkflowLoading, setShipmentWorkflowLoading] = useState(false);
  const [shipmentWorkflowError, setShipmentWorkflowError] = useState<
    string | null
  >(null);
  const [shippingDocuments, setShippingDocuments] = useState<
    SupplierShippingDocument[]
  >([]);
  const [shippingDocumentError, setShippingDocumentError] = useState<
    string | null
  >(null);
  const [confirmingShippingDocumentId, setConfirmingShippingDocumentId] =
    useState<string | null>(null);
  const [creatingShipmentRequest, setCreatingShipmentRequest] = useState(false);
  const [shipmentPackageDrafts, setShipmentPackageDrafts] = useState<
    ShipmentRequestPackageDraft[]
  >([newShipmentPackage()]);
  const [orderSettlement, setOrderSettlement] =
    useState<OrderSettlement | null>(null);
  const [settlementError, setSettlementError] = useState<string | null>(null);
  const [reconcilingSettlement, setReconcilingSettlement] = useState(false);
  const detailsRequestId = useRef(0);
  const linkedOrderRequestStarted = useRef(false);

  const clearOrderLinkParam = useCallback(() => {
    const url = new URL(window.location.href);
    url.searchParams.delete("order_uuid");
    url.searchParams.delete("orderReference");
    url.searchParams.delete("orderId");
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const searchOrderIdentifier = async () => {
    const term = search.trim();
    if (!term) return;
    const isUuid =
      /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
        term,
      );
    const isOrderReference = /^JB-\d{6}-\d{6,}$/i.test(term);
    if (!isUuid && !isOrderReference) return;
    const params = new URLSearchParams({
      skip: "0",
      take: "10",
    });
    if (isOrderReference) {
      params.set("orderReference", term.toUpperCase());
    }
    if (isUuid) params.set("orderId", term);
    setActionError(null);
    try {
      const response = await apiFetch.get(`/orders?${params}`, {
        withCredentials: true,
      });
      const matches: Order[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      if (!matches.length) {
        setActionError("No order found for that reference or internal ID.");
        return;
      }
      setOrders((current) => {
        const byId = new Map(current.map((order) => [order.id, order]));
        matches.forEach((order) => byId.set(order.id, order));
        const next = Array.from(byId.values());
        ordersRef.current = next;
        return next;
      });
    } catch (lookupError) {
      setActionError(errorMessage(lookupError));
    }
  };

  const loadOrders = useCallback(async (append = false) => {
    const skip = append ? ordersRef.current.length : 0;
    if (append) setLoadingMore(true);
    else {
      setLoading(true);
      setError(null);
    }

    try {
      const response = await apiFetch.get(
        `/orders?skip=${skip}&take=${PAGE_SIZE}`,
        { withCredentials: true },
      );
      const batch: Order[] = Array.isArray(response.data)
        ? response.data
        : Array.isArray(response.data?.data)
          ? response.data.data
          : [];
      setOrders((current) => {
        const next = append ? [...current, ...batch] : batch;
        ordersRef.current = next;
        return next;
      });
      setHasMore(batch.length === PAGE_SIZE);
    } catch (loadError) {
      setError(errorMessage(loadError));
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  }, []);

  const loadRevenueSummary = useCallback(async () => {
    setRevenueLoading(true);
    setRevenueError(null);
    try {
      const response = await apiFetch.get("/orders/revenue-summary", {
        withCredentials: true,
      });
      setRevenueSummary(response.data as CompanyRevenueSummary);
    } catch (loadError) {
      setRevenueError(errorMessage(loadError));
    } finally {
      setRevenueLoading(false);
    }
  }, []);

  const applyDatePreset = (preset: Exclude<OrderDatePreset, "ALL">) => {
    setDatePreset(preset);
    if (preset === "CUSTOM") return;

    const today = new Date();
    const end = new Date(
      today.getFullYear(),
      today.getMonth(),
      today.getDate(),
    );
    const start = new Date(end);
    if (preset === "LAST_7_DAYS") start.setDate(start.getDate() - 6);
    if (preset === "LAST_30_DAYS") start.setDate(start.getDate() - 29);
    if (preset === "THIS_MONTH") start.setDate(1);

    setDateFrom(dateInputValue(start));
    setDateTo(dateInputValue(end));
  };

  useEffect(() => {
    void loadOrders();
    void loadRevenueSummary();
  }, [loadOrders, loadRevenueSummary]);

  useEffect(() => {
    if (!selectedOrder) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        detailsRequestId.current += 1;
        setSelectedOrder(null);
        clearOrderLinkParam();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [clearOrderLinkParam, selectedOrder]);

  const updateOrderStatus = async (order: Order, status: OrderStatus) => {
    setUpdatingStatusOrderId(order.id);
    setError(null);
    try {
      await apiFetch.patch(
        `/orders/${encodeURIComponent(order.id)}/status`,
        { status },
        { withCredentials: true },
      );
      setOrders((current) =>
        current.map((item) =>
          item.id === order.id ? { ...item, status } : item,
        ),
      );
      ordersRef.current = ordersRef.current.map((item) =>
        item.id === order.id ? { ...item, status } : item,
      );
      setSelectedOrder((current) =>
        current?.id === order.id ? { ...current, status } : current,
      );
    } catch (statusError) {
      await Swal.fire({
        title: t("orderStatusUpdateFailed"),
        text: errorMessage(statusError),
        icon: "warning",
        confirmButtonColor: "#31a69c",
      });
    } finally {
      setUpdatingStatusOrderId(null);
    }
  };

  const markOrderReadyForPickup = async (order: Order) => {
    setActionError(null);
    setShipmentWorkflowError(null);
    setMarkingOrderReadyForPickupId(order.id);
    try {
      const response = await apiFetch.post<{
        readyForPickup: boolean;
        shipmentReadyAt: string;
      }>(
        `/orders/${encodeURIComponent(order.id)}/ready-for-pickup`,
        {},
        { withCredentials: true },
      );
      if (!response.data.readyForPickup) {
        throw new Error(t("orderNotMarkedReady"));
      }
      setReadyForPickupOrderIds((current) => new Set(current).add(order.id));
      const workflowResponse = await apiFetch.get<ShipmentWorkflow>(
        `/orders/${encodeURIComponent(order.id)}/shipment-request`,
        { withCredentials: true },
      );
      setShipmentWorkflow(workflowResponse.data);
      setShipmentWorkflowOrderId(order.id);
      await Swal.fire({
        title: t("readyForBuyerFreight"),
        text: t("readyForBuyerFreightDescription"),
        icon: "success",
        confirmButtonColor: "#31a69c",
      });
    } catch (readyError) {
      setActionError(errorMessage(readyError));
    } finally {
      setMarkingOrderReadyForPickupId(null);
    }
  };

  const createShipmentRequest = async (order: Order) => {
    setCreatingShipmentRequest(true);
    setShipmentWorkflowError(null);
    try {
      await apiFetch.post(
        `/orders/${encodeURIComponent(order.id)}/shipment-request`,
        {
          packages: shipmentPackageDrafts.map((item) => ({
            ...item,
            grossWeight: Number(item.grossWeight),
            length: Number(item.length),
            width: Number(item.width),
            height: Number(item.height),
            notes: item.notes.trim() || undefined,
          })),
        },
        { withCredentials: true },
      );
      const response = await apiFetch.get<ShipmentWorkflow>(
        `/orders/${encodeURIComponent(order.id)}/shipment-request`,
        { withCredentials: true },
      );
      setShipmentWorkflow(response.data);
      setShipmentPackageDrafts(
        response.data.request?.packages.map(shipmentPackageDraft) ?? [
          newShipmentPackage(),
        ],
      );
      setShipmentWorkflowOrderId(order.id);
    } catch (requestError) {
      setShipmentWorkflowError(errorMessage(requestError));
    } finally {
      setCreatingShipmentRequest(false);
    }
  };

  const confirmShippingDocument = async (
    order: Order,
    document: SupplierShippingDocument,
  ) => {
    setShippingDocumentError(null);
    setConfirmingShippingDocumentId(document.id);
    try {
      const response = await apiFetch.post<SupplierShippingDocument>(
        `/orders/${encodeURIComponent(order.id)}/shipping-documents/${encodeURIComponent(document.id)}/confirm`,
        {},
        { withCredentials: true },
      );
      setShippingDocuments((current) =>
        current.map((item) => (item.id === document.id ? response.data : item)),
      );
    } catch (reason) {
      setShippingDocumentError(errorMessage(reason));
    } finally {
      setConfirmingShippingDocumentId(null);
    }
  };

  const downloadShippingDocument = async (
    order: Order,
    document: SupplierShippingDocument,
  ) => {
    setShippingDocumentError(null);
    try {
      const response = await apiFetch.get<Blob>(
        `/orders/${encodeURIComponent(order.id)}/shipping-documents/${encodeURIComponent(document.id)}/file`,
        { withCredentials: true, responseType: "blob" },
      );
      const fileUrl = URL.createObjectURL(response.data);
      const link = window.document.createElement("a");
      link.href = fileUrl;
      link.download = document.filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(fileUrl), 60_000);
    } catch (reason) {
      setShippingDocumentError(errorMessage(reason));
    }
  };

  const updateShipmentPackage = (
    index: number,
    field: keyof ShipmentRequestPackageDraft,
    value: string,
  ) => {
    setShipmentPackageDrafts((current) =>
      current.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    );
  };

  const addShipmentPackage = () => {
    setShipmentPackageDrafts((current) => [
      ...current,
      newShipmentPackage(String(current.length + 1)),
    ]);
  };

  const removeShipmentPackage = (index: number) => {
    setShipmentPackageDrafts((current) =>
      current.length > 1
        ? current.filter((_item, itemIndex) => itemIndex !== index)
        : current,
    );
  };

  const submitShipmentRequest = (
    event: FormEvent<HTMLFormElement>,
    order: Order,
  ) => {
    event.preventDefault();
    void createShipmentRequest(order);
  };

  const reconcileOrderSettlement = async (
    event: FormEvent<HTMLFormElement>,
    order: Order,
  ) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    setReconcilingSettlement(true);
    setSettlementError(null);
    try {
      const response = await apiFetch.patch<OrderSettlement>(
        `/orders/${encodeURIComponent(order.id)}/settlement/reconcile`,
        {
          externalReference: String(formData.get("externalReference") ?? ""),
          notes: String(formData.get("notes") ?? ""),
        },
        { withCredentials: true },
      );
      setOrderSettlement(response.data);
    } catch (reconciliationError) {
      setSettlementError(errorMessage(reconciliationError));
    } finally {
      setReconcilingSettlement(false);
    }
  };

  const openOrderDetails = useCallback(async (order: Order) => {
    const url = new URL(window.location.href);
    url.searchParams.set("orderReference", order.orderReference);
    window.history.replaceState(window.history.state, "", url);
    const requestId = ++detailsRequestId.current;
    setSelectedOrder(order);
    setSelectedOrderItems([]);
    setSelectedOrderPayments([]);
    setCustomerOrderSummary(null);
    setSelectedOrderFulfillments([]);
    setSupplierTradeOrigin(null);
    setDetailsError(null);
    setPaymentsError(null);
    setCustomerOrderSummaryError(null);
    setFulfillmentsError(null);
    setSupplierProfileError(null);
    setShipmentWorkflow(null);
    setShippingDocuments([]);
    setShippingDocumentError(null);
    setShipmentPackageDrafts([newShipmentPackage()]);
    setShipmentWorkflowOrderId(order.id);
    setShipmentWorkflowLoading(true);
    setShipmentWorkflowError(null);
    setOrderSettlement(null);
    setSettlementError(null);
    setDetailsLoading(true);
    const results = await Promise.allSettled([
      apiFetch.get(
        `/orders/${encodeURIComponent(order.id)}/items?skip=0&take=500`,
        { withCredentials: true },
      ),
      apiFetch.get(
        `/payments?orderId=${encodeURIComponent(order.id)}&skip=0&take=100`,
        { withCredentials: true },
      ),
      apiFetch.get(`/orders/${encodeURIComponent(order.id)}/fulfillments`, {
        withCredentials: true,
      }),
      apiFetch.get("/companies/me/profile", { withCredentials: true }),
      apiFetch.get(
        `/orders/customer-summary?customerId=${encodeURIComponent(order.customerId)}`,
        { withCredentials: true },
      ),
      apiFetch.get<ShipmentWorkflow>(
        `/orders/${encodeURIComponent(order.id)}/shipment-request`,
        { withCredentials: true },
      ),
      apiFetch.get<OrderSettlement | null>(
        `/orders/${encodeURIComponent(order.id)}/settlement`,
        { withCredentials: true },
      ),
      apiFetch.get<SupplierShippingDocument[]>(
        `/orders/${encodeURIComponent(order.id)}/shipping-documents`,
        { withCredentials: true },
      ),
    ]);
    if (detailsRequestId.current !== requestId) return;

    const [
      itemsResult,
      paymentsResult,
      fulfillmentsResult,
      supplierProfileResult,
      customerOrderSummaryResult,
      shipmentWorkflowResult,
      orderSettlementResult,
      shippingDocumentsResult,
    ] = results;
    if (itemsResult.status === "fulfilled") {
      const data = itemsResult.value.data;
      setSelectedOrderItems(
        Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [],
      );
    } else {
      setDetailsError(errorMessage(itemsResult.reason));
    }

    if (paymentsResult.status === "fulfilled") {
      const data = paymentsResult.value.data;
      setSelectedOrderPayments(
        Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [],
      );
    } else {
      setPaymentsError(errorMessage(paymentsResult.reason));
    }

    if (customerOrderSummaryResult.status === "fulfilled") {
      setCustomerOrderSummary(
        customerOrderSummaryResult.value.data as CustomerOrderSummary,
      );
    } else {
      setCustomerOrderSummaryError(
        errorMessage(customerOrderSummaryResult.reason),
      );
    }

    if (fulfillmentsResult.status === "fulfilled") {
      const data = fulfillmentsResult.value.data;
      setSelectedOrderFulfillments(
        Array.isArray(data) ? data : Array.isArray(data?.data) ? data.data : [],
      );
    } else {
      setFulfillmentsError(errorMessage(fulfillmentsResult.reason));
    }
    if (supplierProfileResult.status === "fulfilled") {
      const profile = supplierProfileResult.value.data as PurchaseOrderParty;
      setSupplierTradeOrigin({
        city: profile.supplierCity,
        country: profile.supplierCountry,
      });
    } else {
      setSupplierProfileError(errorMessage(supplierProfileResult.reason));
    }
    if (shipmentWorkflowResult.status === "fulfilled") {
      setShipmentWorkflow(shipmentWorkflowResult.value.data);
      setShipmentPackageDrafts(
        shipmentWorkflowResult.value.data.request?.packages.map(
          shipmentPackageDraft,
        ) ?? [newShipmentPackage()],
      );
      if (shipmentWorkflowResult.value.data.shipmentReadyAt) {
        setReadyForPickupOrderIds((current) => new Set(current).add(order.id));
      }
    } else {
      setShipmentWorkflowError(errorMessage(shipmentWorkflowResult.reason));
    }
    setShipmentWorkflowLoading(false);
    if (orderSettlementResult.status === "fulfilled") {
      setOrderSettlement(orderSettlementResult.value.data);
    } else {
      setSettlementError(errorMessage(orderSettlementResult.reason));
    }
    if (shippingDocumentsResult.status === "fulfilled") {
      setShippingDocuments(shippingDocumentsResult.value.data);
    } else {
      setShippingDocumentError(errorMessage(shippingDocumentsResult.reason));
    }
    setDetailsLoading(false);
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const orderReference = params.get("orderReference");
    const legacyOrderUuid = params.get("order_uuid");
    const orderId = params.get("orderId");
    const lookup = orderReference
      ? `orderReference=${encodeURIComponent(orderReference)}`
      : orderId
        ? `orderId=${encodeURIComponent(orderId)}`
        : legacyOrderUuid
          ? `order_uuid=${encodeURIComponent(legacyOrderUuid)}`
          : null;
    if (!lookup || linkedOrderRequestStarted.current) return;
    linkedOrderRequestStarted.current = true;

    void (async () => {
      try {
        const response = await apiFetch.get(`/orders?${lookup}&skip=0&take=1`, {
          withCredentials: true,
        });
        const linkedOrders: Order[] = Array.isArray(response.data)
          ? response.data
          : Array.isArray(response.data?.data)
            ? response.data.data
            : [];
        const linkedOrder = linkedOrders[0];
        if (!linkedOrder) {
          throw new Error("Order link is invalid or you do not have access.");
        }
        setOrders((current) => {
          const next = current.some((order) => order.id === linkedOrder.id)
            ? current
            : [linkedOrder, ...current];
          ordersRef.current = next;
          return next;
        });
        await openOrderDetails(linkedOrder);
      } catch (linkError) {
        setActionError(errorMessage(linkError));
      }
    })();
  }, [openOrderDetails]);

  const closeOrderDetails = () => {
    detailsRequestId.current += 1;
    setSelectedOrder(null);
    clearOrderLinkParam();
    setDetailsLoading(false);
    setDetailsError(null);
    setCustomerOrderSummary(null);
    setCustomerOrderSummaryError(null);
    setPaymentsError(null);
    setFulfillmentsError(null);
    setSupplierProfileError(null);
  };

  const copyOrderId = async (order: Order) => {
    setActionError(null);
    try {
      await navigator.clipboard.writeText(order.orderReference);
      setCopiedOrderId(order.id);
      window.setTimeout(
        () =>
          setCopiedOrderId((current) =>
            current === order.id ? null : current,
          ),
        1800,
      );
    } catch {
      setActionError(t("couldNotCopyOrderReference"));
    }
  };

  const copyOrderLink = async (order: Order) => {
    setActionError(null);
    try {
      const url = new URL(window.location.href);
      url.searchParams.set("orderReference", order.orderReference);
      await navigator.clipboard.writeText(url.toString());
      setCopiedOrderLinkId(order.id);
      window.setTimeout(
        () =>
          setCopiedOrderLinkId((current) =>
            current === order.id ? null : current,
          ),
        1800,
      );
    } catch {
      setActionError(t("couldNotCopyOrderLink"));
    }
  };

  const printOrderDocument = async (
    order: Order,
    documentKind: OrderDocumentKind,
  ) => {
    const isPackingList = documentKind === "packing-list";
    const documentTitle =
      documentKind === "invoice"
        ? "Invoice"
        : isPackingList
          ? "Packing List"
          : "Purchase Order";
    setPrintError(null);
    const printWindow = window.open("", "_blank");
    if (!printWindow) {
      setPrintError(t("allowPopupsForDocument"));
      return;
    }
    printWindow.document.write(
      `<!doctype html><html><head><title>Preparing ${documentTitle}</title></head><body>Preparing ${documentTitle.toLowerCase()}…</body></html>`,
    );
    printWindow.document.close();
    setPrintingOrderId(order.id);
    try {
      const [
        itemsResponse,
        sellerResponse,
        buyerResponse,
        shippingAddressResponse,
        invoiceAddressResponse,
        paymentTermResponse,
        approvalsResponse,
      ] = await Promise.all([
        apiFetch.get(
          `/orders/${encodeURIComponent(order.id)}/items?skip=0&take=500`,
          { withCredentials: true },
        ),
        apiFetch.get("/companies/me/profile", { withCredentials: true }),
        apiFetch.get(`/customers/${encodeURIComponent(order.customerId)}`, {
          withCredentials: true,
        }),
        order.shippingAddressId
          ? apiFetch.get(
              `/customer-addresses/${encodeURIComponent(order.shippingAddressId)}`,
              { withCredentials: true },
            )
          : Promise.resolve(null),
        order.invoiceAddressId
          ? apiFetch.get(
              `/customer-addresses/${encodeURIComponent(order.invoiceAddressId)}`,
              { withCredentials: true },
            )
          : Promise.resolve(null),
        order.paymentTermId
          ? apiFetch.get(
              `/payment-terms/${encodeURIComponent(order.paymentTermId)}`,
              { withCredentials: true },
            )
          : Promise.resolve(null),
        apiFetch.get(
          `/order-approvals?orderId=${encodeURIComponent(order.id)}&skip=0&take=100`,
          { withCredentials: true },
        ),
      ]);
      const items: OrderItem[] = Array.isArray(itemsResponse.data)
        ? itemsResponse.data
        : Array.isArray(itemsResponse.data?.data)
          ? itemsResponse.data.data
          : [];
      const seller = sellerResponse.data as PurchaseOrderParty;
      const buyer = buyerResponse.data as PurchaseOrderParty;
      const shippingAddress = shippingAddressResponse?.data as
        PurchaseOrderAddress | undefined;
      const invoiceAddress = invoiceAddressResponse?.data as
        PurchaseOrderAddress | undefined;
      const paymentTerm = paymentTermResponse?.data as
        PurchaseOrderPaymentTerm | undefined;
      const approvals: PurchaseOrderApproval[] = Array.isArray(
        approvalsResponse.data,
      )
        ? approvalsResponse.data
        : Array.isArray(approvalsResponse.data?.data)
          ? approvalsResponse.data.data
          : [];
      const amount = (value: number) =>
        escapeHtml(formatAmount(value, order.currency));
      const lines = items
        .map((item) =>
          isPackingList
            ? `
                <tr>
                  <td>
                    <strong>${escapeHtml(item.product_name || "Product name unavailable")}</strong>
                    <br><small>SKU: ${escapeHtml(item.product_sku)}</small>
                  </td>
                  <td class="number">${escapeHtml(item.quantity)}</td>
                </tr>`
            : `
                <tr>
                  <td>
                    <strong>${escapeHtml(item.product_name || "Product name unavailable")}</strong>
                    <br><small>SKU: ${escapeHtml(item.product_sku)}</small>
                  </td>
                  <td class="number">${escapeHtml(item.quantity)}</td>
                  <td class="number">${amount(item.price)}</td>
                  <td class="number">${amount(item.price * item.quantity)}</td>
                </tr>`,
        )
        .join("");
      const itemSubtotal = items.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0,
      );
      const approvalStatus =
        approvals.length === 0
          ? "Not configured"
          : approvals.some((approval) => approval.status === "REJECTED")
            ? "Rejected"
            : approvals.every((approval) => approval.status === "APPROVED")
              ? "Approved"
              : "Pending";
      const addressMarkup = (address?: PurchaseOrderAddress) =>
        address
          ? `<p><strong>${escapeHtml(address.name || "")}</strong></p>
             ${address.address_line_one ? `<p class="muted">${escapeHtml(address.address_line_one)}</p>` : ""}
             ${address.address_line_two ? `<p class="muted">${escapeHtml(address.address_line_two)}</p>` : ""}
             ${[
               address.city,
               address.region,
               address.postalCode,
               address.country,
             ]
               .filter(Boolean)
               .map((part) => `<p class="muted">${escapeHtml(part)}</p>`)
               .join("")}
             ${address.phone ? `<p class="muted">Phone: ${escapeHtml(address.phone)}</p>` : ""}`
          : `<p class="muted">No address provided</p>`;
      const approvalRows = approvals
        .map((approval) => {
          const approverName = [
            approval.approver?.firstName,
            approval.approver?.lastName,
          ]
            .filter(Boolean)
            .join(" ");
          return `<tr>
            <td>${escapeHtml(approverName || "Approver")}</td>
            <td>${escapeHtml(approval.status)}</td>
            <td>${approval.decidedAt ? escapeHtml(new Date(approval.decidedAt).toLocaleDateString()) : "—"}</td>
          </tr>`;
        })
        .join("");
      const logo = seller.logoMediaId
        ? `<img class="logo" src="${escapeHtml(getMediaUrl(seller.logoMediaId))}" alt="${escapeHtml(seller.name || "Seller")} logo">`
        : "";
      const expectedDelivery = order.requested_delivery_date
        ? `<p>Expected delivery: ${escapeHtml(new Date(order.requested_delivery_date).toLocaleDateString())}</p>`
        : "";
      const printedAt = new Intl.DateTimeFormat(undefined, {
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date());
      const documentReference = [
        `Order reference: ${escapeHtml(order.orderReference)}`,
        ...(documentKind === "order" && order.purchase_order_number
          ? [`PO Number: ${escapeHtml(order.purchase_order_number)}`]
          : []),
      ]
        .map((reference) => `<p class="muted">${reference}</p>`)
        .join("");
      const approvalMarkup =
        documentKind === "order"
          ? `<p class="muted">Approval status: ${approvalStatus}</p>`
          : "";
      const addressSections = isPackingList
        ? `<section class="parties"><div><h2>Ship To</h2>${addressMarkup(shippingAddress)}</div></section>`
        : `<section class="parties">
             <div><h2>Ship To</h2>${addressMarkup(shippingAddress)}</div>
             <div><h2>Bill To</h2>${addressMarkup(invoiceAddress)}</div>
           </section>`;
      const paymentTermsMarkup =
        !isPackingList && paymentTerm
          ? `<section class="section"><h2>Payment Terms</h2><p>${escapeHtml(paymentTerm.name || "")}${paymentTerm.netDays ? ` (Net ${escapeHtml(paymentTerm.netDays)} days)` : ""}${order.paymentDueAt ? ` · Due ${escapeHtml(new Date(order.paymentDueAt).toLocaleDateString())}` : ""}${order.paymentDiscountPercent && order.paymentDiscountDays ? ` · ${escapeHtml(order.paymentDiscountPercent)}% discount if paid within ${escapeHtml(order.paymentDiscountDays)} days` : ""}</p></section>`
          : "";
      const tableHead = isPackingList
        ? `<thead><tr><th>Item / SKU</th><th class="number">Quantity</th></tr></thead>`
        : `<thead><tr><th>Item / SKU</th><th class="number">Quantity</th><th class="number">Unit price</th><th class="number">Line total</th></tr></thead>`;
      const tableFooter = isPackingList
        ? ""
        : `<tfoot>
             <tr><th colspan="3" class="number">Items subtotal</th><th class="number">${amount(itemSubtotal)}</th></tr>
             <tr><th colspan="3" class="number">Grand total</th><th class="number">${amount(order.order_total)}</th></tr>
           </tfoot>`;
      const approvalSection =
        documentKind === "order" && approvals.length > 0
          ? `<section class="section"><h2>Approval Workflow</h2><table><thead><tr><th>Approver</th><th>Status</th><th>Decision date</th></tr></thead><tbody>${approvalRows}</tbody></table></section>`
          : "";
      const html = `<!doctype html>
        <html>
          <head>
            <meta charset="utf-8">
            <title>${documentTitle} ${escapeHtml(order.orderReference)}</title>
            <style>
              @page { margin: 16mm; }
              body { color: #0f172a; font: 14px Arial, sans-serif; margin: 0 auto; max-width: 900px; }
              header { align-items: flex-start; border-bottom: 1px solid #cbd5e1; display: flex; justify-content: space-between; margin-bottom: 30px; padding-bottom: 20px; }
              h1 { font-size: 28px; margin: 0 0 12px; }
              h2 { color: #64748b; font-size: 11px; letter-spacing: .08em; margin: 0 0 8px; text-transform: uppercase; }
              p { margin: 4px 0; }
              .muted { color: #475569; }
              .logo { display: block; height: 64px; margin-bottom: 16px; max-width: 192px; object-fit: contain; object-position: left; }
              .parties { display: grid; gap: 32px; grid-template-columns: 1fr 1fr; margin-bottom: 32px; }
              .section { margin: 28px 0; }
              table { border-collapse: collapse; text-align: left; width: 100%; }
              th { border-bottom: 1px solid #cbd5e1; border-top: 1px solid #cbd5e1; color: #475569; font-size: 11px; text-transform: uppercase; }
              td { border-bottom: 1px solid #e2e8f0; }
              th, td { padding: 12px 8px; }
              .number { text-align: right; }
              tfoot th { border: 0; color: #0f172a; font-size: 15px; padding-top: 20px; text-transform: none; }
              @media screen { body { padding: 40px; } }
            </style>
          </head>
          <body>
            <header>
              <div>
                ${logo}
                <h1>${documentTitle}</h1>
                <p class="muted">${documentReference}</p>
                <p class="muted">Date: ${escapeHtml(printedAt)}</p>
                ${approvalMarkup}
                <p class="muted">Currency: ${escapeHtml(order.currency || "—")}</p>
              </div>
              <div class="muted">${expectedDelivery}</div>
            </header>
            <section class="parties">
              <div>
                <h2>Merchant Information</h2>
                <p><strong>${escapeHtml(seller.name || order.store?.name || "Seller")}</strong></p>
                <p class="muted">Branch / Warehouse: ${escapeHtml(order.store?.name || "—")}</p>
                ${seller.website ? `<p class="muted">${escapeHtml(seller.website)}</p>` : ""}
                ${seller.taxId ? `<p class="muted">TIN: ${escapeHtml(seller.taxId)}</p>` : ""}
                ${seller.vatNumber ? `<p class="muted">VAT: ${escapeHtml(seller.vatNumber)}</p>` : ""}
              </div>
              <div>
                <h2>Buyer Information</h2>
                <p><strong>${escapeHtml(buyer.name || order.customer?.name || "Buyer")}</strong></p>
                ${buyer.email || order.customer?.email ? `<p class="muted">${escapeHtml(buyer.email || order.customer?.email)}</p>` : ""}
                ${buyer.taxId ? `<p class="muted">TIN: ${escapeHtml(buyer.taxId)}</p>` : ""}
                ${buyer.vatNumber ? `<p class="muted">VAT: ${escapeHtml(buyer.vatNumber)}</p>` : ""}
              </div>
            </section>
            ${addressSections}
            ${paymentTermsMarkup}
            <table>
              ${tableHead}
              <tbody>${lines}</tbody>
              ${tableFooter}
            </table>
            ${approvalSection}
          </body>
        </html>`;
      printWindow.document.open();
      printWindow.document.write(html);
      printWindow.document.close();
      await printWindow.document.fonts.ready;
      const logoImage = printWindow.document.querySelector("img");
      if (logoImage && !logoImage.complete) {
        await new Promise<void>((resolve) => {
          logoImage.onload = () => resolve();
          logoImage.onerror = () => resolve();
          window.setTimeout(resolve, 5000);
        });
      }
      printWindow.focus();
      printWindow.print();
    } catch (loadError) {
      printWindow.close();
      setPrintError(errorMessage(loadError));
    } finally {
      setPrintingOrderId(null);
    }
  };

  const exportOrdersCsv = () => {
    const header = [
      "Order Reference",
      "Purchase order number",
      "Created at",
      "Customer",
      "Customer email",
      "Store",
      "Channel",
      "Status",
      "Item count",
      "Total",
      "Currency",
    ];
    const rows = visibleOrders.map((order) => [
      order.orderReference,
      order.purchase_order_number,
      order.createdAt,
      order.customer?.name,
      order.customer?.email,
      order.store?.name,
      order.channel?.name,
      orderStatusLabel(order.status ?? "NEW"),
      order._count?.items,
      order.order_total,
      order.currency,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n");
    const blob = new Blob(["\uFEFF", csv], {
      type: "text/csv;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `jambobridge-orders-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const storeOptions = useMemo(() => {
    const stores = new Map<string, string>();
    for (const order of orders) {
      if (order.store) stores.set(order.store.id, order.store.name);
    }
    return Array.from(stores);
  }, [orders]);

  const statusCounts = useMemo(() => {
    const counts: Record<OrderStatus, number> = {
      NEW: 0,
      PROCESSING: 0,
      SHIPPED: 0,
      DELIVERED: 0,
      COMPLETED: 0,
      CANCELLED: 0,
    };
    for (const order of orders) {
      counts[order.status ?? "NEW"] += 1;
    }
    return counts;
  }, [orders]);

  const visibleOrders = useMemo(() => {
    const term = search.trim().toLowerCase();
    const from = dateFrom ? new Date(`${dateFrom}T00:00:00`).getTime() : null;
    const to = dateTo ? new Date(`${dateTo}T23:59:59.999`).getTime() : null;
    return orders.filter((order) => {
      const matchesSearch =
        !term ||
        [
          order.orderReference,
          order.id,
          order.purchase_order_number,
          order.customer?.name,
          order.customer?.email,
          order.store?.name,
          order.channel?.name,
        ]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(term));
      const matchesStatus =
        statusFilter === "ALL" || (order.status ?? "NEW") === statusFilter;
      const matchesStore =
        storeFilter === "ALL" || order.storeId === storeFilter;
      const createdAt = order.createdAt
        ? new Date(order.createdAt).getTime()
        : NaN;
      const matchesDate =
        (!from && !to) ||
        (Number.isFinite(createdAt) &&
          (from === null || createdAt >= from) &&
          (to === null || createdAt <= to));
      return matchesSearch && matchesStatus && matchesStore && matchesDate;
    });
  }, [dateFrom, dateTo, orders, search, statusFilter, storeFilter]);

  const customerCount = new Set(orders.map((order) => order.customerId)).size;
  const paymentSettledTotal = selectedOrderPayments.reduce(
    (total, payment) => total + payment.amount + payment.discountAmount,
    0,
  );
  const paymentStatus: PaymentStatus | null = detailsLoading
    ? null
    : paymentsError
      ? "Unavailable"
      : selectedOrder
        ? paymentSettledTotal + 0.000001 >= selectedOrder.order_total
          ? "Paid"
          : paymentSettledTotal > 0
            ? "Partially paid"
            : "Pending"
        : null;
  const hasActiveFilters =
    Boolean(search.trim() || dateFrom || dateTo) ||
    statusFilter !== "ALL" ||
    storeFilter !== "ALL";
  const orderTimeline = useMemo<OrderTimelineEvent[]>(() => {
    if (!selectedOrder) return [];
    const events: OrderTimelineEvent[] = [];
    if (selectedOrder.createdAt) {
      events.push({
        id: "placed",
        title: t("timelineOrderPlaced"),
        date: selectedOrder.createdAt,
        icon: "placed",
      });
    }
    for (const payment of selectedOrderPayments) {
      events.push({
        id: `payment-${payment.id}`,
        title: t("timelinePaymentReceived"),
        date: payment.paidAt,
        detail: `${formatAmount(payment.amount, selectedOrder.currency)} · ${payment.method}`,
        icon: "payment",
      });
    }
    for (const fulfillment of selectedOrderFulfillments) {
      if (fulfillment.shippedAt) {
        events.push({
          id: `shipped-${fulfillment.id}`,
          title: t("orderStatusShipped"),
          date: fulfillment.shippedAt,
          detail: [
            fulfillment.shipping_method,
            fulfillment.shipping_tracking_code
              ? `${t("orderDetailsTrackingNumber")}: ${fulfillment.shipping_tracking_code}`
              : null,
          ]
            .filter(Boolean)
            .join(" · "),
          icon: "shipped",
        });
      }
    }
    events.push({
      id: "current-status",
      title: `${t("orderDetailsCurrentStatus")} · ${orderStatusLabel(selectedOrder.status ?? "NEW")}`,
      date: null,
      icon: "status",
    });
    return events.sort((left, right) => {
      if (!left.date) return right.date ? 1 : 0;
      if (!right.date) return -1;
      return new Date(left.date).getTime() - new Date(right.date).getTime();
    });
  }, [selectedOrder, selectedOrderFulfillments, selectedOrderPayments, t]);

  const renderStatusControl = (order: Order) => {
    const status = order.status ?? "NEW";
    return (
      <select
        aria-label={`${t("orderDetailsFulfillmentStatusFor")} ${order.orderReference}`}
        value={status}
        disabled={
          updatingStatusOrderId === order.id ||
          NEXT_ORDER_STATUSES[status].length === 0
        }
        onChange={(event) => {
          const nextStatus = NEXT_ORDER_STATUSES[status].find(
            (candidate) => candidate === event.target.value,
          );
          if (nextStatus) void updateOrderStatus(order, nextStatus);
        }}
        className={`rounded-full border-0 px-2.5 py-1 text-xs font-semibold focus:ring-2 focus:ring-[#31a69c]/40 disabled:cursor-default disabled:opacity-100 ${orderStatusClasses(status)}`}
      >
        <option value={status}>
          {updatingStatusOrderId === order.id
            ? t("saving")
            : orderStatusLabel(status)}
        </option>
        {NEXT_ORDER_STATUSES[status].map((nextStatus) => (
          <option key={nextStatus} value={nextStatus}>
            {orderStatusLabel(nextStatus)}
          </option>
        ))}
      </select>
    );
  };

  return (
    <>
      <main className="screen-orders mx-auto w-full min-w-0 max-w-7xl p-2 sm:p-4 md:p-6">
        <header className="mb-7 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="mb-1 text-sm font-medium text-[#31a69c]">
              {t("sales")}
            </p>
            <h1 className="text-2xl font-semibold text-slate-800">
              {t("orders")}
            </h1>
            <p className="mt-1 text-sm text-slate-500">
              {t("ordersDescription")}
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadOrders()}
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 disabled:opacity-60"
          >
            <RefreshCw size={16} className={loading ? "animate-spin" : ""} />
            {t("refresh")}
          </button>
        </header>

        {error && (
          <div
            role="alert"
            className="mb-5 flex items-center justify-between gap-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span>{error}</span>
            <button
              type="button"
              className="shrink-0 font-medium underline"
              onClick={() => void loadOrders()}
            >
              {t("tryAgain")}
            </button>
          </div>
        )}

        {printError && !selectedOrder && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            Could not prepare the order document: {printError}
          </div>
        )}

        {actionError && !selectedOrder && (
          <div
            role="alert"
            className="mb-5 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            {actionError}
          </div>
        )}

        <section className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            { label: t("ordersLoaded"), value: orders.length.toLocaleString() },
            {
              label: t("customersRepresented"),
              value: customerCount.toLocaleString(),
            },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
            >
              <p className="text-sm text-slate-500">{card.label}</p>
              {loading ? (
                <div className="mt-2 h-7 w-24 animate-pulse rounded bg-slate-100" />
              ) : (
                <p className="mt-1 text-2xl font-semibold text-slate-800">
                  {card.value}
                </p>
              )}
            </div>
          ))}
          <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-slate-500">{t("revenue")}</p>
            {revenueLoading ? (
              <div className="mt-2 h-7 w-40 animate-pulse rounded bg-slate-100" />
            ) : revenueError ? (
              <div>
                <p className="mt-1 text-lg font-semibold text-slate-500">
                  {t("unavailable")}
                </p>
                <p role="alert" className="mt-1 text-xs text-red-700">
                  {t("couldNotLoadRevenue")}: {revenueError}
                </p>
                <button
                  type="button"
                  onClick={() => void loadRevenueSummary()}
                  className="mt-1 text-xs font-medium text-[#247f77] underline"
                >
                  {t("tryAgain")}
                </button>
              </div>
            ) : revenueSummary &&
              revenueSummary.revenueByCurrency.length > 0 ? (
              <>
                <div className="mt-1 space-y-0.5">
                  {revenueSummary.revenueByCurrency.map(
                    ({ currency, revenue }) => (
                      <p
                        key={currency ?? "unspecified"}
                        className="text-2xl font-semibold text-slate-800"
                      >
                        {formatAmount(revenue, currency)}
                      </p>
                    ),
                  )}
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  {t("recordedPaymentsExcludingCancelled")}
                </p>
              </>
            ) : (
              <>
                <p className="mt-1 text-2xl font-semibold text-slate-800">—</p>
                <p className="mt-1 text-xs text-slate-500">
                  {t("noRecordedRevenueYet")}
                </p>
              </>
            )}
          </div>
        </section>

        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="flex flex-col gap-4 border-b border-slate-100 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="font-medium text-slate-800">{t("orderList")}</h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  {t("ordersLoadedSummary")
                    .replace(
                      "{shown}",
                      new Intl.NumberFormat(
                        languageConfig[language].tag,
                      ).format(visibleOrders.length),
                    )
                    .replace(
                      "{loaded}",
                      new Intl.NumberFormat(
                        languageConfig[language].tag,
                      ).format(orders.length),
                    )}
                </p>
              </div>
              <button
                type="button"
                onClick={exportOrdersCsv}
                disabled={visibleOrders.length === 0}
                className="inline-flex items-center justify-center gap-2 self-start rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50 sm:self-auto"
              >
                <Download size={16} />
                {t("exportCsv")}
              </button>
            </div>

            <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-[minmax(220px,2fr)_minmax(150px,1.4fr)_repeat(2,minmax(120px,1fr))]">
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-500">
                {t("searchOrdersLabel")}
                <span className="relative block">
                  <Search
                    size={16}
                    className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    value={search}
                    onChange={(event) => setSearch(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter") {
                        event.preventDefault();
                        void searchOrderIdentifier();
                      }
                    }}
                    placeholder={t("searchOrdersPlaceholder")}
                    aria-label={t("searchOrdersInputLabel")}
                    className="h-10 w-full rounded-lg border border-slate-200 pl-9 pr-3 text-sm font-normal text-slate-700 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                  />
                </span>
              </label>
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-500">
                {t("storeLabel")}
                <select
                  aria-label={t("filterOrdersByStore")}
                  value={storeFilter}
                  onChange={(event) => setStoreFilter(event.target.value)}
                  className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                >
                  <option value="ALL">{t("allStores")}</option>
                  {storeOptions.map(([id, name]) => (
                    <option value={id} key={id}>
                      {name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-500">
                {t("ordersFromDate")}
                <input
                  type="date"
                  aria-label={t("ordersFromDate")}
                  value={dateFrom}
                  max={dateTo || undefined}
                  onChange={(event) => {
                    setDateFrom(event.target.value);
                    setDatePreset(
                      event.target.value || dateTo ? "CUSTOM" : "ALL",
                    );
                  }}
                  className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
              </label>
              <label className="grid min-w-0 gap-1.5 text-xs font-medium text-slate-500">
                {t("ordersToDate")}
                <input
                  type="date"
                  aria-label={t("ordersToDate")}
                  value={dateTo}
                  min={dateFrom || undefined}
                  onChange={(event) => {
                    setDateTo(event.target.value);
                    setDatePreset(
                      dateFrom || event.target.value ? "CUSTOM" : "ALL",
                    );
                  }}
                  className="h-10 min-w-0 w-full rounded-lg border border-slate-200 bg-white px-3 text-sm font-normal text-slate-700 outline-none focus:border-[#31a69c] focus:ring-2 focus:ring-[#31a69c]/20"
                />
              </label>
            </div>

            <div
              className="flex flex-wrap items-center gap-2"
              aria-label={t("filterOrdersByDate")}
            >
              <span className="mr-1 text-xs font-medium text-slate-500">
                {t("dateRange")}
              </span>
              {(
                [
                  ["TODAY", "today"],
                  ["LAST_7_DAYS", "last7Days"],
                  ["LAST_30_DAYS", "last30Days"],
                  ["THIS_MONTH", "thisMonth"],
                  ["CUSTOM", "customRange"],
                ] as const
              ).map(([preset, labelKey]) => (
                <button
                  type="button"
                  key={preset}
                  aria-pressed={datePreset === preset}
                  onClick={() => applyDatePreset(preset)}
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
                    datePreset === preset
                      ? "border-[#31a69c] bg-[#31a69c] text-white"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  {t(labelKey)}
                </button>
              ))}
            </div>

            <div
              className="flex flex-wrap gap-2"
              aria-label="Filter by order status"
            >
              <button
                type="button"
                aria-pressed={statusFilter === "ALL"}
                onClick={() => setStatusFilter("ALL")}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusFilter === "ALL" ? "border-slate-700 bg-slate-800 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
              >
                All ({orders.length})
              </button>
              {ORDER_STATUSES.map((status) => (
                <button
                  type="button"
                  key={status}
                  aria-pressed={statusFilter === status}
                  onClick={() =>
                    setStatusFilter(statusFilter === status ? "ALL" : status)
                  }
                  className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${statusFilter === status ? `border-transparent ring-2 ring-offset-1 ${orderStatusClasses(status)}` : `border-transparent ${orderStatusClasses(status)} opacity-80 hover:opacity-100`}`}
                >
                  {orderStatusLabel(status)} ({statusCounts[status]})
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="space-y-3 p-4">
              {[0, 1, 2, 3, 4].map((item) => (
                <div
                  key={item}
                  className="h-12 animate-pulse rounded-lg bg-slate-100"
                />
              ))}
            </div>
          ) : visibleOrders.length === 0 ? (
            <div className="px-6 py-16 text-center">
              <ShoppingCart className="mx-auto mb-3 text-slate-300" size={38} />
              <h3 className="font-medium text-slate-700">
                {!hasActiveFilters
                  ? "No orders yet"
                  : statusFilter !== "ALL"
                    ? t("noOrdersWithStatus")
                    : dateFrom || dateTo
                      ? "No orders found for the selected period"
                      : "No matching orders found"}
              </h3>
              <p className="mt-1 text-sm text-slate-500">
                {hasActiveFilters
                  ? statusFilter !== "ALL" && (dateFrom || dateTo)
                    ? "for the selected period."
                    : "Try adjusting your search or filters."
                  : "Orders will appear here when customers place them."}
              </p>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearch("");
                    setStoreFilter("ALL");
                    setDateFrom("");
                    setDateTo("");
                    setDatePreset("ALL");
                    setStatusFilter("ALL");
                  }}
                  className="mt-4 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  Clear Filters
                </button>
              )}
              {hasMore && (
                <button
                  type="button"
                  onClick={() => void loadOrders(true)}
                  disabled={loadingMore}
                  className="mt-4 rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                >
                  {loadingMore
                    ? t("loading")
                    : `${t("loadMore")} ${t("orders")}`}
                </button>
              )}
            </div>
          ) : (
            <>
              <div className="hidden overflow-x-auto xl:block">
                <table className="w-full min-w-[1050px] text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-4 py-3 font-medium">
                        {t("orderReferenceLabel")}
                      </th>
                      <th className="px-4 py-3 font-medium">{t("placed")}</th>
                      <th className="px-4 py-3 font-medium">{t("customer")}</th>
                      <th className="px-4 py-3 font-medium">
                        {t("storeChannel")}
                      </th>
                      <th className="px-4 py-3 font-medium">{t("status")}</th>
                      <th className="px-4 py-3 text-right font-medium">
                        {t("items")}
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        {t("total")}
                      </th>
                      <th className="px-4 py-3 text-right font-medium">
                        {t("actions")}
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {visibleOrders.map((order) => (
                      <tr key={order.id} className="hover:bg-slate-50/70">
                        <td className="px-4 py-4">
                          <div className="flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => void openOrderDetails(order)}
                              title={order.orderReference}
                              className="font-semibold text-[#247f77] hover:underline"
                            >
                              {displayOrderReference(order)}
                            </button>
                            <button
                              type="button"
                              onClick={() => void copyOrderId(order)}
                              title={`${t("copyOrderReference")} ${order.orderReference}`}
                              aria-label={`${t("copyOrderReference")} ${displayOrderReference(order)}`}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                            >
                              <Copy size={14} />
                            </button>
                            {copiedOrderId === order.id && (
                              <span className="text-xs text-emerald-700">
                                {t("copied")}
                              </span>
                            )}
                          </div>
                          {order.purchase_order_number && (
                            <div className="mt-1 text-xs text-slate-500">
                              PO {order.purchase_order_number}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4 whitespace-nowrap text-sm text-slate-600">
                          {order.createdAt
                            ? formatDateTime(order.createdAt)
                            : "—"}
                        </td>
                        <td className="px-4 py-4">
                          <div className="font-medium text-slate-700">
                            {order.customer?.name || t("unknownCustomer")}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {order.customer?.email || ""}
                          </div>
                          {order.shippingAddress?.phone && (
                            <div className="mt-0.5 text-xs text-slate-500">
                              {order.shippingAddress.phone}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-slate-700">
                            {order.store?.name || t("unknownStore")}
                          </div>
                          <div className="mt-0.5 text-xs text-slate-500">
                            {order.channel?.name || t("unknownChannel")}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {renderStatusControl(order)}
                        </td>
                        <td className="px-4 py-4 text-right text-slate-600">
                          {order._count?.items ?? "—"}
                        </td>
                        <td className="px-4 py-4 text-right font-semibold text-slate-800">
                          {formatAmount(order.order_total, order.currency)}
                        </td>
                        <td className="px-4 py-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => void openOrderDetails(order)}
                              aria-label={`${t("viewOrderDetails")} ${displayOrderReference(order)}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            >
                              <Eye size={15} />
                              {t("view")}
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                void printOrderDocument(order, "order")
                              }
                              disabled={printingOrderId === order.id}
                              aria-label={`${t("printPurchaseOrder")} ${order.orderReference}`}
                              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                            >
                              <Printer size={15} />
                              {printingOrderId === order.id
                                ? t("preparing")
                                : t("printAction")}
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <ul className="divide-y divide-slate-100 xl:hidden">
                {visibleOrders.map((order) => (
                  <li key={order.id} className="space-y-3 p-4">
                    <div className="flex min-w-0 items-start justify-between gap-3">
                      <div className="min-w-0">
                        <div className="flex min-w-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => void openOrderDetails(order)}
                            title={order.orderReference}
                            className="truncate font-semibold text-[#247f77] hover:underline"
                          >
                            {displayOrderReference(order)}
                          </button>
                          <button
                            type="button"
                            onClick={() => void copyOrderId(order)}
                            title={`${t("copyOrderReference")} ${order.orderReference}`}
                            aria-label={`${t("copyOrderReference")} ${displayOrderReference(order)}`}
                            className="shrink-0 rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                          >
                            <Copy size={14} />
                          </button>
                          {copiedOrderId === order.id && (
                            <span className="shrink-0 text-xs text-emerald-700">
                              {t("copied")}
                            </span>
                          )}
                        </div>
                        {order.purchase_order_number && (
                          <p className="mt-1 break-words text-xs text-slate-500">
                            PO {order.purchase_order_number}
                          </p>
                        )}
                      </div>
                      <p className="min-w-0 max-w-[55%] break-words text-right text-sm font-semibold text-slate-800">
                        {formatAmount(order.order_total, order.currency)}
                      </p>
                    </div>

                    <dl className="grid min-w-0 grid-cols-2 gap-x-3 gap-y-3 text-sm">
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {t("placed")}
                        </dt>
                        <dd className="mt-1 break-words text-slate-700">
                          {order.createdAt
                            ? formatDateTime(order.createdAt)
                            : "—"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">{t("items")}</dt>
                        <dd className="mt-1 text-slate-700">
                          {order._count?.items ?? "—"}
                        </dd>
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {t("customer")}
                        </dt>
                        <dd className="mt-1 break-words font-medium text-slate-700">
                          {order.customer?.name || t("unknownCustomer")}
                        </dd>
                        {order.customer?.email && (
                          <dd className="mt-0.5 break-all text-xs text-slate-500">
                            {order.customer.email}
                          </dd>
                        )}
                        {order.shippingAddress?.phone && (
                          <dd className="mt-0.5 break-words text-xs text-slate-500">
                            {order.shippingAddress.phone}
                          </dd>
                        )}
                      </div>
                      <div className="min-w-0">
                        <dt className="text-xs text-slate-500">
                          {t("storeChannel")}
                        </dt>
                        <dd className="mt-1 break-words text-slate-700">
                          {order.store?.name || t("unknownStore")}
                        </dd>
                        <dd className="mt-0.5 break-words text-xs text-slate-500">
                          {order.channel?.name || t("unknownChannel")}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
                      {renderStatusControl(order)}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => void openOrderDetails(order)}
                          aria-label={`${t("viewOrderDetails")} ${displayOrderReference(order)}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                        >
                          <Eye size={15} />
                          {t("view")}
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            void printOrderDocument(order, "order")
                          }
                          disabled={printingOrderId === order.id}
                          aria-label={`${t("printPurchaseOrder")} ${order.orderReference}`}
                          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                        >
                          <Printer size={15} />
                          {printingOrderId === order.id
                            ? t("preparing")
                            : t("printAction")}
                        </button>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {hasMore && (
                <div className="border-t border-slate-100 p-4 text-center">
                  <button
                    type="button"
                    onClick={() => void loadOrders(true)}
                    disabled={loadingMore}
                    className="rounded-lg border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60"
                  >
                    {loadingMore
                      ? t("loading")
                      : `${t("loadMore")} ${t("orders")}`}
                  </button>
                </div>
              )}
            </>
          )}
        </section>
      </main>
      {selectedOrder && (
        <div className="fixed inset-0 z-[60]">
          <button
            type="button"
            className="absolute inset-0 h-full w-full cursor-default bg-slate-950/40"
            onClick={closeOrderDetails}
            aria-label={t("closeOrderDetails")}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="order-details-title"
            className="absolute inset-y-0 right-0 flex w-full max-w-xl flex-col bg-white shadow-2xl"
          >
            <header className="flex items-start justify-between gap-4 border-b border-slate-200 px-5 py-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                  {t("orderDetailsTitle")}
                </p>
                <h2
                  id="order-details-title"
                  className="mt-1 text-xl font-semibold text-slate-900"
                >
                  {displayOrderReference(selectedOrder)}
                </h2>
                <p
                  className="mt-1 break-all text-xs text-slate-500"
                  title={selectedOrder.orderReference}
                >
                  {selectedOrder.orderReference}
                </p>
              </div>
              <button
                type="button"
                onClick={closeOrderDetails}
                aria-label={t("closeOrderDetails")}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 hover:text-slate-800"
              >
                <X size={20} />
              </button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto p-5">
              {detailsError && (
                <div
                  role="alert"
                  className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-700"
                >
                  <p>{detailsError}</p>
                  <button
                    type="button"
                    className="mt-2 font-semibold underline"
                    onClick={() => void openOrderDetails(selectedOrder)}
                  >
                    {t("tryAgain")}
                  </button>
                </div>
              )}

              <section className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                    {t("orderDetailsStatus")}
                  </p>
                  <div className="mt-2">
                    {renderStatusControl(selectedOrder)}
                  </div>
                  {selectedOrder.status === "PROCESSING" && (
                    <p className="mt-2 max-w-sm text-xs text-slate-500">
                      {t("processingOrderGuidance")}
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => void copyOrderId(selectedOrder)}
                  className="inline-flex items-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                >
                  <Copy size={15} />
                  {copiedOrderId === selectedOrder.id
                    ? t("copiedOrderReference")
                    : t("copyOrderReference")}
                </button>
              </section>

              {selectedOrder.status === "PROCESSING" && (
                <section className="space-y-4 rounded-xl border border-teal-200 bg-teal-50 p-4">
                  <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                      <h3 className="font-semibold text-teal-900">
                        {t("freightHandoffTitle")}
                      </h3>
                      <p className="mt-1 max-w-md text-sm text-teal-800">
                        {t("freightHandoffDescription")}
                      </p>
                    </div>
                    {shipmentWorkflowLoading &&
                    shipmentWorkflowOrderId === selectedOrder.id ? (
                      <span className="text-sm text-teal-800">
                        {t("loadingShipmentRequest")}
                      </span>
                    ) : shipmentWorkflow?.shipmentReadyAt ||
                      readyForPickupOrderIds.has(selectedOrder.id) ? (
                      <span className="text-sm font-semibold text-teal-800">
                        {t("goodsReadyForShipment")}
                      </span>
                    ) : (
                      <button
                        type="button"
                        onClick={() =>
                          void markOrderReadyForPickup(selectedOrder)
                        }
                        disabled={
                          markingOrderReadyForPickupId === selectedOrder.id
                        }
                        className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:cursor-wait disabled:opacity-60"
                      >
                        <Truck size={16} />
                        {markingOrderReadyForPickupId === selectedOrder.id
                          ? t("markingGoodsReady")
                          : t("markGoodsReady")}
                      </button>
                    )}
                  </div>

                  {shipmentWorkflowError && (
                    <p className="text-sm text-red-700" role="alert">
                      {shipmentWorkflowError}
                    </p>
                  )}

                  {shipmentWorkflow?.request && (
                    <div className="rounded-lg border border-teal-200 bg-white p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                            {t("shipmentRequest")}
                          </p>
                          <p className="mt-1 font-semibold text-slate-900">
                            {shipmentWorkflow.request.requestNumber}
                          </p>
                          <p className="mt-1 text-xs text-slate-500">
                            {t("requestRound")}:{" "}
                            {shipmentWorkflow.request.round}
                          </p>
                        </div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-700">
                          {t(
                            SHIPMENT_REQUEST_STATUS_TRANSLATION_KEYS[
                              shipmentWorkflow.request.status
                            ],
                          )}
                        </span>
                      </div>

                      {shipmentWorkflow.request.status === "EXPIRED" && (
                        <div className="mt-3">
                          <p className="text-sm text-slate-600">
                            {t("expiredRequestMessage")}
                          </p>
                        </div>
                      )}
                      {shipmentWorkflow.request.status === "OPEN" &&
                        shipmentWorkflow.request.packages.length === 0 && (
                          <p className="mt-3 text-sm text-amber-800">
                            {t("legacyPackageRequestMessage")}
                          </p>
                        )}

                      {shipmentWorkflow.request.packages.length > 0 &&
                        shipmentWorkflow.request.status !== "EXPIRED" && (
                          <div className="mt-4">
                            <h4 className="text-sm font-semibold text-slate-900">
                              {t("packageSpecificationsSent")}
                            </h4>
                            <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                              {shipmentWorkflow.request.packages.map((item) => (
                                <li
                                  key={item.packageNumber}
                                  className="rounded-lg border border-slate-200 bg-slate-50 p-3"
                                >
                                  <p className="font-semibold text-slate-800">
                                    {t("packageLabel")} {item.packageNumber}
                                  </p>
                                  <dl className="mt-2 space-y-2 text-sm">
                                    <div>
                                      <dt className="text-xs font-medium text-slate-500">
                                        {t("grossWeight")}
                                      </dt>
                                      <dd className="mt-0.5 text-slate-700">
                                        {item.grossWeight} {item.weightUnit}
                                      </dd>
                                    </div>
                                    <div>
                                      <dt className="text-xs font-medium text-slate-500">
                                        {t("packageDimensions")}
                                      </dt>
                                      <dd className="mt-0.5 text-slate-700">
                                        {item.length} × {item.width} ×{" "}
                                        {item.height} {item.dimensionUnit}
                                      </dd>
                                    </div>
                                    {item.notes && (
                                      <div>
                                        <dt className="text-xs font-medium text-slate-500">
                                          {t("packageNotesLabel")}
                                        </dt>
                                        <dd className="mt-0.5 break-words text-slate-700">
                                          {item.notes}
                                        </dd>
                                      </div>
                                    )}
                                  </dl>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                      <p className="mt-3 text-sm text-slate-600">
                        {t("buyerReceivesCarrierOffers")}
                      </p>
                    </div>
                  )}

                  {shipmentWorkflow?.shipmentReadyAt &&
                    (!shipmentWorkflow.request ||
                      shipmentWorkflow.request.status === "EXPIRED" ||
                      (shipmentWorkflow.request.status === "OPEN" &&
                        shipmentWorkflow.request.packages.length === 0)) && (
                      <form
                        className="space-y-4 rounded-lg border border-teal-200 bg-white p-4"
                        onSubmit={(event) =>
                          submitShipmentRequest(event, selectedOrder)
                        }
                      >
                        <div>
                          <h3 className="font-semibold text-slate-900">
                            {t("packageDetailsForCarrierQuotes")}
                          </h3>
                          <p className="mt-1 text-sm text-slate-600">
                            {t("enterActualPackageMeasures")}
                          </p>
                        </div>
                        {shipmentPackageDrafts.map((item, index) => (
                          <fieldset
                            className="space-y-3 rounded-lg border border-slate-200 p-3"
                            key={`${selectedOrder.id}-${index}`}
                          >
                            <legend className="px-1 text-sm font-semibold text-slate-800">
                              {t("packageLabel")} {index + 1}
                            </legend>
                            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                              <label className="text-sm text-slate-700">
                                {t("packageNumber")}
                                <input
                                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                  maxLength={50}
                                  onChange={(event) =>
                                    updateShipmentPackage(
                                      index,
                                      "packageNumber",
                                      event.target.value,
                                    )
                                  }
                                  required
                                  value={item.packageNumber}
                                />
                              </label>
                              <label className="text-sm text-slate-700">
                                {t("grossWeight")}
                                <input
                                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                  max="999999999.999"
                                  min="0.001"
                                  onChange={(event) =>
                                    updateShipmentPackage(
                                      index,
                                      "grossWeight",
                                      event.target.value,
                                    )
                                  }
                                  required
                                  step="0.001"
                                  type="number"
                                  value={item.grossWeight}
                                />
                              </label>
                              <label className="text-sm text-slate-700">
                                {t("weightUnit")}
                                <input
                                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                  maxLength={8}
                                  onChange={(event) =>
                                    updateShipmentPackage(
                                      index,
                                      "weightUnit",
                                      event.target.value,
                                    )
                                  }
                                  required
                                  value={item.weightUnit}
                                />
                              </label>
                              {(["length", "width", "height"] as const).map(
                                (dimension) => (
                                  <label
                                    className="text-sm capitalize text-slate-700"
                                    key={dimension}
                                  >
                                    {t(dimension)}
                                    <input
                                      className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                      max="999999999.999"
                                      min="0.001"
                                      onChange={(event) =>
                                        updateShipmentPackage(
                                          index,
                                          dimension,
                                          event.target.value,
                                        )
                                      }
                                      required
                                      step="0.001"
                                      type="number"
                                      value={item[dimension]}
                                    />
                                  </label>
                                ),
                              )}
                              <label className="text-sm text-slate-700">
                                {t("dimensionUnit")}
                                <input
                                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                  maxLength={8}
                                  onChange={(event) =>
                                    updateShipmentPackage(
                                      index,
                                      "dimensionUnit",
                                      event.target.value,
                                    )
                                  }
                                  required
                                  value={item.dimensionUnit}
                                />
                              </label>
                              <label className="text-sm text-slate-700 sm:col-span-2 lg:col-span-3">
                                {t("packageNotesOptional")}
                                <input
                                  className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2"
                                  maxLength={500}
                                  onChange={(event) =>
                                    updateShipmentPackage(
                                      index,
                                      "notes",
                                      event.target.value,
                                    )
                                  }
                                  value={item.notes}
                                />
                              </label>
                            </div>
                            {shipmentPackageDrafts.length > 1 && (
                              <button
                                className="text-sm font-medium text-red-700 hover:text-red-900"
                                onClick={() => removeShipmentPackage(index)}
                                type="button"
                              >
                                {t("removePackage")}
                              </button>
                            )}
                          </fieldset>
                        ))}
                        <div className="flex flex-wrap gap-3">
                          <button
                            className="inline-flex min-h-9 items-center justify-center rounded-lg border border-teal-700 px-3 py-2 text-sm font-semibold text-teal-900 hover:bg-teal-50"
                            onClick={addShipmentPackage}
                            type="button"
                          >
                            {t("addPackage")}
                          </button>
                          <button
                            className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:cursor-wait disabled:opacity-60"
                            disabled={creatingShipmentRequest}
                            type="submit"
                          >
                            {creatingShipmentRequest
                              ? t("openingFreightRequest")
                              : shipmentWorkflow.request
                                ? shipmentWorkflow.request.status === "EXPIRED"
                                  ? t("requestQuotesAgain")
                                  : t("openCorrectedFreightRequest")
                                : t("openFreightRequestForBuyer")}
                          </button>
                        </div>
                      </form>
                    )}
                </section>
              )}

              <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                <div className="flex items-start gap-3">
                  <FileText
                    aria-hidden="true"
                    className="mt-0.5 shrink-0 text-slate-500"
                    size={18}
                  />
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {t("shippingDocuments")}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {t("shippingDocumentsSupplierHelp")}
                    </p>
                  </div>
                </div>
                {shippingDocumentError && (
                  <p className="text-sm text-red-700" role="alert">
                    {shippingDocumentError}
                  </p>
                )}
                {detailsLoading ? (
                  <p className="text-sm text-slate-500">
                    {t("loadingShippingDocuments")}
                  </p>
                ) : shippingDocuments.length === 0 ? (
                  <p className="rounded-lg bg-slate-50 p-3 text-sm text-slate-600">
                    {t("noShippingDocuments")}
                  </p>
                ) : (
                  <ul className="divide-y divide-slate-200 rounded-lg border border-slate-200">
                    {shippingDocuments.map((document) => (
                      <li
                        className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between"
                        key={document.id}
                      >
                        <div className="min-w-0">
                          <p className="break-all text-sm font-semibold text-slate-800">
                            {document.type === "COMMERCIAL_INVOICE"
                              ? t("commercialInvoice")
                              : document.type === "PACKING_LIST"
                                ? t("packingList")
                                : document.type.replaceAll("_", " ")}{" "}
                            · v{document.versionNumber}
                          </p>
                          <p className="mt-1 break-all text-xs text-slate-500">
                            {document.filename}
                          </p>
                          <p className="mt-1 text-xs font-medium text-slate-600">
                            {t(
                              document.status === "PENDING_SUPPLIER_REVIEW"
                                ? "awaitingDocumentReview"
                                : document.status === "SUPPLIER_CONFIRMED"
                                  ? "supplierConfirmedDocument"
                                  : document.status === "SUPERSEDED"
                                    ? "supersededDocument"
                                    : "uploadedDocument",
                            )}
                          </p>
                          {document.status === "PENDING_SUPPLIER_REVIEW" && (
                            <p className="mt-1 text-xs text-amber-800">
                              {t("confirmDocumentAccuracy")}
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 flex-wrap gap-2">
                          <button
                            className="inline-flex min-h-9 items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                            onClick={() =>
                              void downloadShippingDocument(
                                selectedOrder,
                                document,
                              )
                            }
                            type="button"
                          >
                            <Download size={15} />
                            {t("downloadShippingDocument")}
                          </button>
                          {document.status === "PENDING_SUPPLIER_REVIEW" && (
                            <button
                              className="inline-flex min-h-9 items-center justify-center rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:cursor-wait disabled:opacity-60"
                              disabled={confirmingShippingDocumentId !== null}
                              onClick={() =>
                                void confirmShippingDocument(
                                  selectedOrder,
                                  document,
                                )
                              }
                              type="button"
                            >
                              {confirmingShippingDocumentId === document.id
                                ? t("confirmingShippingDocument")
                                : t("confirmShippingDocument")}
                            </button>
                          )}
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              {orderSettlement && (
                <section className="space-y-3 rounded-xl border border-slate-200 p-4">
                  <div>
                    <h3 className="font-semibold text-slate-900">
                      {t("manualSettlementReconciliation")}
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {t("expectedOrderAmount")}:{" "}
                      {formatAmount(
                        Number(orderSettlement.expectedAmount),
                        orderSettlement.currency ?? selectedOrder.currency,
                      )}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-slate-700">
                    {t("status")}:{" "}
                    {t(
                      orderSettlement.status === "AWAITING_PAYMENT"
                        ? "settlementAwaitingPayment"
                        : orderSettlement.status === "READY_FOR_RECONCILIATION"
                          ? "settlementReadyForReconciliation"
                          : "settlementReconciled",
                    )}
                  </p>
                  {settlementError && (
                    <p role="alert" className="text-sm text-red-700">
                      {settlementError}
                    </p>
                  )}
                  {orderSettlement.status === "READY_FOR_RECONCILIATION" && (
                    <form
                      className="grid gap-3"
                      onSubmit={(event) =>
                        void reconcileOrderSettlement(event, selectedOrder)
                      }
                    >
                      <label className="grid gap-1 text-sm font-medium text-slate-700">
                        {t("externalPaymentReference")}
                        <input
                          className="rounded-lg border border-slate-300 px-3 py-2"
                          name="externalReference"
                          maxLength={160}
                          required
                        />
                      </label>
                      <label className="grid gap-1 text-sm font-medium text-slate-700">
                        {t("reconciliationNotes")}
                        <textarea
                          className="rounded-lg border border-slate-300 px-3 py-2"
                          name="notes"
                          maxLength={1000}
                          rows={2}
                        />
                      </label>
                      <button
                        className="inline-flex min-h-10 w-fit items-center justify-center rounded-lg bg-[#31a69c] px-4 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:opacity-60"
                        type="submit"
                        disabled={reconcilingSettlement}
                      >
                        {reconcilingSettlement
                          ? t("saving")
                          : t("recordReconciliation")}
                      </button>
                    </form>
                  )}
                  {orderSettlement.externalReference && (
                    <p className="text-sm text-slate-600">
                      {t("referenceLabel")}: {orderSettlement.externalReference}
                    </p>
                  )}
                </section>
              )}

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-slate-800">{t("actions")}</h3>
                <p className="mt-1 text-xs text-slate-500">
                  {t("downloadActionsDescription")}
                </p>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  <button
                    type="button"
                    onClick={() =>
                      void printOrderDocument(selectedOrder, "order")
                    }
                    disabled={printingOrderId === selectedOrder.id}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-semibold text-white hover:bg-[#278d84] disabled:cursor-wait disabled:opacity-60"
                  >
                    <Printer size={15} />
                    {printingOrderId === selectedOrder.id
                      ? t("preparing")
                      : t("printOrder")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void printOrderDocument(selectedOrder, "invoice")
                    }
                    disabled={printingOrderId === selectedOrder.id}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Download size={15} />
                    {t("downloadInvoice")}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      void printOrderDocument(selectedOrder, "packing-list")
                    }
                    disabled={printingOrderId === selectedOrder.id}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Download size={15} />
                    {t("downloadPackingList")}
                  </button>
                  {selectedOrder.customer?.email ? (
                    <a
                      href={`mailto:${encodeURIComponent(selectedOrder.customer.email)}`}
                      className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-center text-sm font-medium text-slate-700 hover:bg-slate-50"
                    >
                      <Mail size={15} />
                      {t("contactCustomer")}
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title={t("noCustomerEmail")}
                      className="inline-flex min-h-10 cursor-not-allowed items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-400"
                    >
                      <Mail size={15} />
                      {t("contactCustomer")}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void copyOrderLink(selectedOrder)}
                    className="inline-flex min-h-10 items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Copy size={15} />
                    {copiedOrderLinkId === selectedOrder.id
                      ? t("linkCopied")
                      : t("copyOrderLink")}
                  </button>
                </div>
                {printError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {t("printDocumentErrorPrefix")}: {printError}
                  </p>
                )}
                {actionError && (
                  <p
                    role="alert"
                    className="mt-3 rounded-lg bg-red-50 p-3 text-sm text-red-700"
                  >
                    {actionError}
                  </p>
                )}
              </section>

              <section className="grid gap-4 rounded-xl border border-slate-200 p-4 sm:grid-cols-2">
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t("customer")}
                  </h3>
                  <p className="mt-2 font-medium text-slate-800">
                    {selectedOrder.customer?.name || t("unknownCustomer")}
                  </p>
                  {selectedOrder.customer?.email && (
                    <a
                      href={`mailto:${encodeURIComponent(selectedOrder.customer.email)}`}
                      className="mt-1 block break-all text-sm text-[#247f77] hover:underline"
                    >
                      {selectedOrder.customer.email}
                    </a>
                  )}
                  {selectedOrder.shippingAddress?.phone && (
                    <a
                      href={`tel:${encodeURIComponent(selectedOrder.shippingAddress.phone)}`}
                      className="mt-1 block text-sm text-slate-600 hover:underline"
                    >
                      {selectedOrder.shippingAddress.phone}
                    </a>
                  )}
                  <dl className="mt-4 space-y-3 border-t border-slate-100 pt-3">
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {t("customerOrders")}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-slate-800">
                        {customerOrderSummary
                          ? customerOrderSummary.orderCount.toLocaleString()
                          : customerOrderSummaryError
                            ? t("unavailable")
                            : t("loading")}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                        {t("totalSpend")}
                      </dt>
                      <dd className="mt-1 space-y-1 text-sm font-semibold text-slate-800">
                        {customerOrderSummary
                          ? customerOrderSummary.totalSpendByCurrency.length > 0
                            ? customerOrderSummary.totalSpendByCurrency.map(
                                ({ currency, totalSpend }) => (
                                  <span
                                    key={currency ?? "unspecified"}
                                    className="block"
                                  >
                                    {formatAmount(totalSpend, currency)}
                                  </span>
                                ),
                              )
                            : formatAmount(0, selectedOrder.currency)
                          : customerOrderSummaryError
                            ? t("unavailable")
                            : t("loading")}
                      </dd>
                    </div>
                  </dl>
                  <p className="mt-2 text-xs text-slate-500">
                    {t("customerSpendDescription")}
                  </p>
                </div>
                <div>
                  <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                    {t("orderInformation")}
                  </h3>
                  <p className="mt-2 text-sm text-slate-700">
                    {t("placed")}:{" "}
                    {selectedOrder.createdAt
                      ? formatDateTime(selectedOrder.createdAt)
                      : "—"}
                  </p>
                  {selectedOrder.purchase_order_number && (
                    <p className="mt-1 text-sm text-slate-700">
                      {t("purchaseOrderNumber")}:{" "}
                      {selectedOrder.purchase_order_number}
                    </p>
                  )}
                  {selectedOrder.requested_delivery_date && (
                    <p className="mt-1 text-sm text-slate-700">
                      {t("requestedDelivery")}:{" "}
                      {formatDate(selectedOrder.requested_delivery_date)}
                    </p>
                  )}
                </div>
                {selectedOrder.shippingAddress && (
                  <div className="sm:col-span-2">
                    <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500">
                      {t("shippingAddress")}
                    </h3>
                    <p className="mt-2 text-sm leading-6 text-slate-700">
                      {[
                        selectedOrder.shippingAddress.name,
                        selectedOrder.shippingAddress.address_line_one,
                        selectedOrder.shippingAddress.address_line_two,
                        selectedOrder.shippingAddress.city,
                        selectedOrder.shippingAddress.region,
                        selectedOrder.shippingAddress.postalCode,
                        selectedOrder.shippingAddress.country,
                      ]
                        .filter(Boolean)
                        .join(", ") || t("noAddressProvided")}
                    </p>
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-slate-800">
                  {t("storeLabel")}
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("storeLabel")}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-800">
                      {selectedOrder.store?.name || t("unknownStore")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("salesChannel")}
                    </dt>
                    <dd className="mt-1 text-sm font-medium text-slate-800">
                      {selectedOrder.channel?.name || t("notRecorded")}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-slate-800">
                  {t("orderTimeline")}
                </h3>
                {detailsLoading ? (
                  <p className="mt-3 text-sm text-slate-500">
                    {t("loadingOrderEvents")}
                  </p>
                ) : (
                  <ol className="mt-4 ml-2 border-l border-slate-200">
                    {orderTimeline.map((event) => {
                      const EventIcon =
                        event.icon === "payment"
                          ? CreditCard
                          : event.icon === "shipped"
                            ? Truck
                            : event.icon === "status"
                              ? CircleDot
                              : ShoppingCart;
                      return (
                        <li
                          key={event.id}
                          className="relative pb-5 pl-7 last:pb-0"
                        >
                          <span
                            className={`absolute -left-[13px] top-0.5 grid h-6 w-6 place-items-center rounded-full ring-4 ring-white ${
                              event.icon === "status"
                                ? "bg-[#31a69c] text-white"
                                : "bg-emerald-100 text-emerald-700"
                            }`}
                          >
                            <EventIcon size={13} aria-hidden="true" />
                          </span>
                          <p className="text-sm font-medium text-slate-800">
                            {event.title}
                          </p>
                          {event.date && (
                            <p className="mt-0.5 text-xs text-slate-500">
                              {formatDateTime(event.date)}
                            </p>
                          )}
                          {event.detail && (
                            <p className="mt-1 break-words text-xs text-slate-600">
                              {event.detail}
                            </p>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
                <p className="mt-4 text-xs leading-5 text-slate-500">
                  {t("timelineDescription")}
                </p>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-slate-800">
                  {t("crossBorderTradeInformation")}
                </h3>
                <dl className="mt-3 grid gap-3 sm:grid-cols-2">
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("origin")}
                    </dt>
                    <dd className="mt-1 text-sm text-slate-800">
                      {supplierProfileError
                        ? t("couldNotLoadSupplierProfile")
                        : [
                            supplierTradeOrigin?.city,
                            supplierTradeOrigin?.country,
                          ]
                            .filter(Boolean)
                            .join(", ") || t("notProvided")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("destinationLabel")}
                    </dt>
                    <dd className="mt-1 text-sm text-slate-800">
                      {[
                        selectedOrder.shippingAddress?.city,
                        selectedOrder.shippingAddress?.country,
                      ]
                        .filter(Boolean)
                        .join(", ") || t("notProvided")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("transport")}
                    </dt>
                    <dd className="mt-1 text-sm text-slate-800">
                      {Array.from(
                        new Set(
                          selectedOrderFulfillments
                            .map((fulfillment) => fulfillment.shipping_method)
                            .filter(Boolean),
                        ),
                      ).join(", ") || t("notRecorded")}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("customsStatus")}
                    </dt>
                    <dd className="mt-1 text-sm text-slate-800">
                      {t("notRecorded")}
                    </dd>
                  </div>
                  <div className="sm:col-span-2">
                    <dt className="text-xs font-medium uppercase tracking-wide text-slate-500">
                      {t("orderDetailsTrackingNumber")}
                    </dt>
                    <dd className="mt-1 break-all text-sm text-slate-800">
                      {selectedOrderFulfillments
                        .map(
                          (fulfillment) => fulfillment.shipping_tracking_code,
                        )
                        .filter(Boolean)
                        .join(", ") || t("notProvided")}
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="font-semibold text-slate-800">
                        {t("paymentStatus")}
                      </h3>
                      {selectedOrder && !paymentsError && !detailsLoading && (
                        <p className="mt-1 text-xs text-slate-500">
                          {formatAmount(
                            paymentSettledTotal,
                            selectedOrder.currency,
                          )}{" "}
                          {t("settledOf")}{" "}
                          {formatAmount(
                            selectedOrder.order_total,
                            selectedOrder.currency,
                          )}
                        </p>
                      )}
                    </div>
                    {paymentStatus && (
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${PAYMENT_STATUS_CLASSES[paymentStatus]}`}
                      >
                        {t(PAYMENT_STATUS_TRANSLATION_KEYS[paymentStatus])}
                      </span>
                    )}
                  </div>
                  {detailsLoading ? (
                    <p className="mt-3 text-sm text-slate-500">
                      {t("loadingPayments")}
                    </p>
                  ) : paymentsError ? (
                    <p role="alert" className="mt-3 text-sm text-red-700">
                      {t("couldNotLoadPayments")}: {paymentsError}
                    </p>
                  ) : selectedOrderPayments.length > 0 ? (
                    <ul className="mt-3 space-y-3">
                      {selectedOrderPayments.map((payment) => (
                        <li
                          key={payment.id}
                          className="border-t border-slate-100 pt-3 first:border-0 first:pt-0"
                        >
                          <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                            <div>
                              <dt className="text-xs text-slate-500">
                                {t("method")}
                              </dt>
                              <dd className="mt-1 font-medium text-slate-700">
                                {formatPaymentMethod(payment.method)}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-slate-500">
                                {t("amount")}
                              </dt>
                              <dd className="mt-1 font-semibold text-slate-800">
                                {formatAmount(
                                  payment.amount,
                                  selectedOrder.currency,
                                )}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-slate-500">
                                {t("referenceLabel")}
                              </dt>
                              <dd className="mt-1 break-all font-medium text-slate-700">
                                {payment.reference || t("notProvided")}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-xs text-slate-500">
                                {t("paidDate")}
                              </dt>
                              <dd className="mt-1 font-medium text-slate-700">
                                {formatDate(payment.paidAt)}
                              </dd>
                            </div>
                          </dl>
                          {payment.discountAmount > 0 && (
                            <p className="mt-1 text-xs text-slate-500">
                              {t("discountApplied")}:{" "}
                              {formatAmount(
                                payment.discountAmount,
                                selectedOrder.currency,
                              )}
                            </p>
                          )}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-3 text-sm text-slate-500">
                      {t("noPaymentRecords")}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-slate-200 p-4">
                  <h3 className="font-semibold text-slate-800">
                    {t("fulfillment")}
                  </h3>
                  {detailsLoading ? (
                    <p
                      className="mt-3 text-sm text-slate-500"
                      aria-live="polite"
                    >
                      {t("loadingFulfillmentDetails")}
                    </p>
                  ) : (
                    <>
                      {fulfillmentsError && (
                        <p role="alert" className="mt-3 text-sm text-red-700">
                          {t("couldNotLoadFulfillment")}: {fulfillmentsError}
                        </p>
                      )}
                      <ul className="mt-3 space-y-3">
                        {(selectedOrderFulfillments.length > 0
                          ? selectedOrderFulfillments
                          : [null]
                        ).map((fulfillment, index) => {
                          const unavailable = fulfillmentsError
                            ? t("unavailable")
                            : t("notRecorded");
                          const carrier =
                            fulfillment?.channelCourier?.custom_name?.trim() ||
                            fulfillment?.channelCourier?.courier?.name?.trim() ||
                            unavailable;

                          return (
                            <li
                              key={fulfillment?.id ?? `no-fulfillment-${index}`}
                              className="border-t border-slate-100 pt-3 first:border-0 first:pt-0"
                            >
                              <dl className="grid grid-cols-2 gap-x-4 gap-y-3 text-sm">
                                <div>
                                  <dt className="text-xs text-slate-500">
                                    {t("carrier")}
                                  </dt>
                                  <dd className="mt-1 font-medium text-slate-700">
                                    {carrier}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs text-slate-500">
                                    {t("shippingMethod")}
                                  </dt>
                                  <dd className="mt-1 font-medium text-slate-700">
                                    {fulfillment?.shipping_method ||
                                      unavailable}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs text-slate-500">
                                    {t("orderDetailsTrackingNumber")}
                                  </dt>
                                  <dd className="mt-1 break-all font-medium text-slate-700">
                                    {fulfillment?.shipping_tracking_code ||
                                      (fulfillment
                                        ? t("notProvided")
                                        : unavailable)}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs text-slate-500">
                                    {t("shippedDate")}
                                  </dt>
                                  <dd className="mt-1 font-medium text-slate-700">
                                    {fulfillment?.shippedAt
                                      ? new Date(
                                          fulfillment.shippedAt,
                                        ).toLocaleDateString(
                                          languageConfig[language].tag,
                                        )
                                      : unavailable}
                                  </dd>
                                </div>
                                <div>
                                  <dt className="text-xs text-slate-500">
                                    {t("deliveredDate")}
                                  </dt>
                                  <dd className="mt-1 font-medium text-slate-700">
                                    {fulfillment?.deliveredAt
                                      ? new Date(
                                          fulfillment.deliveredAt,
                                        ).toLocaleDateString(
                                          languageConfig[language].tag,
                                        )
                                      : unavailable}
                                  </dd>
                                </div>
                              </dl>
                            </li>
                          );
                        })}
                      </ul>
                    </>
                  )}
                </div>
              </section>

              <section className="rounded-xl border border-slate-200 p-4">
                <h3 className="font-semibold text-slate-800">
                  {t("internalNotes")}
                </h3>
                <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-500">
                  {t("internalNotesUnavailable")}
                </p>
              </section>

              <section>
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold text-slate-800">{t("items")}</h3>
                  <span className="text-sm text-slate-500">
                    {selectedOrder._count?.items ?? selectedOrderItems.length}{" "}
                    {t("items")}
                  </span>
                </div>
                {detailsLoading ? (
                  <div
                    className="space-y-2"
                    aria-label={t("loadingOrderItems")}
                  >
                    {[0, 1, 2].map((item) => (
                      <div
                        key={item}
                        className="h-12 animate-pulse rounded-lg bg-slate-100"
                      />
                    ))}
                  </div>
                ) : selectedOrderItems.length > 0 ? (
                  <ul className="divide-y divide-slate-100 rounded-xl border border-slate-200">
                    {selectedOrderItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex min-w-0 items-center justify-between gap-3 px-3 py-3 text-sm sm:gap-4 sm:px-4"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="break-words font-medium text-slate-800">
                            {item.product_name || t("productNameUnavailable")}
                          </p>
                          <p className="break-all text-xs text-slate-500">
                            {t("sku")}: {item.product_sku}
                          </p>
                          <p className="break-words text-xs text-slate-500">
                            {t("quantity")} {item.quantity} ·{" "}
                            {formatAmount(item.price, selectedOrder.currency)}{" "}
                            {t("each")}
                          </p>
                        </div>
                        <div className="max-w-[42%] shrink-0 break-words text-right">
                          <p className="text-xs text-slate-500">
                            {t("subtotal")}
                          </p>
                          <p className="font-medium text-slate-700">
                            {formatAmount(
                              item.price * item.quantity,
                              selectedOrder.currency,
                            )}
                          </p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  !detailsLoading && (
                    <p className="rounded-lg bg-slate-50 p-4 text-sm text-slate-500">
                      {t("noItemDetails")}
                    </p>
                  )
                )}
                <div className="mt-4 border-t border-slate-200 pt-3">
                  <dl className="space-y-2 text-sm">
                    <div className="flex justify-between gap-4 text-slate-600">
                      <dt>{t("subtotal")}</dt>
                      <dd className="font-medium text-slate-800">
                        {formatAmount(
                          selectedOrder.order_total,
                          selectedOrder.currency,
                        )}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 text-slate-600">
                      <dt>{t("shippingLabel")}</dt>
                      <dd className="font-medium text-slate-800">
                        {formatAmount(0, selectedOrder.currency)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 text-slate-600">
                      <dt>{t("discountLabel")}</dt>
                      <dd className="font-medium text-slate-800">
                        {formatAmount(0, selectedOrder.currency)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 text-slate-600">
                      <dt>{t("taxVat")}</dt>
                      <dd className="font-medium text-slate-800">
                        {formatAmount(0, selectedOrder.currency)}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-4 border-t border-slate-200 pt-3 font-semibold text-slate-800">
                      <dt>{t("total")}</dt>
                      <dd>
                        {formatAmount(
                          selectedOrder.order_total,
                          selectedOrder.currency,
                        )}
                      </dd>
                    </div>
                  </dl>
                </div>
              </section>
            </div>
          </aside>
        </div>
      )}
    </>
  );
}
