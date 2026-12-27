"use client";
import { useEffect, useRef, useState } from "react";
import { apiFetch } from "../../api/client";
import { ProductRow, type ProductRowData } from "./ProductRow";
import React from "react";
import Swal from "sweetalert2";
import {
  ArchiveRestore,
  Download,
  FileSpreadsheet,
  Trash2,
  Upload,
} from "lucide-react";
import Link from "next/link";
import type ExcelJS from "exceljs";

const productColumns = [
  { key: "image", label: "Image", align: "center" as const },
  { key: "name", label: "Name", align: "left" as const },
  { key: "sku", label: "SKU", align: "left" as const },
  { key: "status", label: "Status", align: "center" as const },
  { key: "stock", label: "Stock", align: "right" as const },
  { key: "price", label: "Price", align: "right" as const },
  { key: "actions", label: "Actions", align: "center" as const },
];

interface ProductRecord extends ProductRowData {
  name?: string;
  sku?: string;
  type?: string;
  status?: string;
  stockQuantity?: number | string;
  stock?: number | string;
  basePrice?: number;
  discountPrice?: number;
  lowStock?: number;
  currency?: string;
  storeId?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  visible?: boolean;
  brandId?: string;
  categoryId?: string;
  subCategoryId?: string;
  taxRateId?: string | null;
  media?: { path?: string; thumb_path?: string }[];
}

interface ProductListResponse {
  data?: ProductRecord[];
  total?: number;
}

interface ProductSheetRecord {
  rowNumber: number;
  name: string;
  sku: string;
  type: string;
  storeId: string;
  stockQuantity: number;
  lowStock: number;
  basePrice: number;
  discountPrice?: number;
  status?: string;
  description?: string;
  metaTitle?: string;
  metaDescription?: string;
  keywords?: string;
  visible?: boolean;
  brandId?: string;
  categoryId?: string;
  subCategoryId?: string;
  taxRateId?: string;
}

const productSheetColumns = [
  { header: "Name", key: "name", width: 28 },
  { header: "SKU", key: "sku", width: 20 },
  { header: "Type", key: "type", width: 18 },
  { header: "Store ID", key: "storeId", width: 38 },
  { header: "Stock Quantity", key: "stockQuantity", width: 18 },
  { header: "Low Stock", key: "lowStock", width: 14 },
  { header: "Base Price", key: "basePrice", width: 14 },
  { header: "Discount Price", key: "discountPrice", width: 16 },
  { header: "Status", key: "status", width: 16 },
  { header: "Description", key: "description", width: 40 },
  { header: "Meta Title", key: "metaTitle", width: 28 },
  { header: "Meta Description", key: "metaDescription", width: 40 },
  { header: "Keywords", key: "keywords", width: 28 },
  { header: "Visible", key: "visible", width: 12 },
  { header: "Brand ID", key: "brandId", width: 38 },
  { header: "Category ID", key: "categoryId", width: 38 },
  { header: "Subcategory ID", key: "subCategoryId", width: 38 },
  { header: "Tax Rate ID", key: "taxRateId", width: 38 },
] as const;

const maxProductImportRows = 500;
const maxProductImportFileSize = 10 * 1024 * 1024;

async function createProductWorkbook(includeSampleRow = false) {
  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  workbook.creator = "JamboBridge";
  const instructions = workbook.addWorksheet("Instructions");
  instructions.addRows([
    ["Product import template"],
    [
      "Fill in product rows on the Products sheet. Do not change the column headers.",
    ],
    [
      "Required: Name, SKU, Type, Store ID. Store ID must belong to your company.",
    ],
    [
      "The Products sheet contains a sample row. Replace its Store ID with your own store UUID, or delete the row before importing.",
    ],
    ["Stock Quantity, Low Stock, and Base Price default to 0 when blank."],
    ["Status must be DRAFT or PUBLISHED. Visible accepts TRUE or FALSE."],
    [`Import supports up to ${maxProductImportRows} products per workbook.`],
    [
      "Optional IDs must belong to your company. Imports create products; they do not update existing products.",
    ],
  ]);
  instructions.getColumn(1).width = 110;
  instructions.getRow(1).font = { bold: true, size: 16 };

  const products = workbook.addWorksheet("Products");
  products.columns = productSheetColumns.map((column) => ({ ...column }));
  products.views = [{ state: "frozen", ySplit: 1 }];
  products.autoFilter = {
    from: "A1",
    to: `${String.fromCharCode(64 + productSheetColumns.length)}1`,
  };
  products.getRow(1).font = { bold: true, color: { argb: "FFFFFFFF" } };
  products.getRow(1).fill = {
    type: "pattern",
    pattern: "solid",
    fgColor: { argb: "FF31A69C" },
  };
  if (includeSampleRow) {
    products.addRow({
      name: "Sample Coffee Beans",
      sku: "SAMPLE-COFFEE-001",
      type: "STANDARD",
      storeId: "00000000-0000-4000-8000-000000000001",
      stockQuantity: 25,
      lowStock: 5,
      basePrice: 12.5,
      discountPrice: "",
      status: "DRAFT",
      description: "Example product row. Replace or remove before importing.",
      metaTitle: "Sample Coffee Beans",
      metaDescription: "A sample product for demonstrating the import format.",
      keywords: "sample, coffee",
      visible: true,
      brandId: "",
      categoryId: "",
      subCategoryId: "",
      taxRateId: "",
    });
  }
  return { workbook, products };
}

function normalizeSheetHeader(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]/g, "");
}

function getSheetCellValue(cell: ExcelJS.Cell): unknown {
  const value = cell.value;
  if (value === null || value === undefined) return "";
  if (value instanceof Date) return value.toISOString();
  if (typeof value === "object") {
    if ("result" in value) return value.result ?? "";
    if ("richText" in value) {
      return value.richText.map((part) => part.text).join("");
    }
    if ("text" in value) return value.text;
    return "";
  }
  return value;
}

function sheetNumber(value: unknown, field: string, rowNumber: number) {
  if (value === "") return undefined;
  const number = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(number)) {
    throw new Error(`Row ${rowNumber}: ${field} must be a number.`);
  }
  return number;
}

function sheetText(value: unknown) {
  return value === null || value === undefined ? "" : String(value).trim();
}

async function parseProductWorkbook(file: File): Promise<ProductSheetRecord[]> {
  if (file.size > maxProductImportFileSize) {
    throw new Error("The workbook must be 10 MB or smaller.");
  }

  const ExcelJS = (await import("exceljs")).default;
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.load(await file.arrayBuffer());
  const worksheet = workbook.getWorksheet("Products") ?? workbook.worksheets[0];
  if (!worksheet || worksheet.rowCount < 2) {
    throw new Error(
      "The workbook must contain a header and at least one product row.",
    );
  }
  if (worksheet.rowCount > maxProductImportRows + 1) {
    throw new Error(
      `Import supports up to ${maxProductImportRows} product rows.`,
    );
  }

  const headers = new Map<string, number>();
  worksheet.getRow(1).eachCell((cell, columnNumber) => {
    const header = normalizeSheetHeader(sheetText(getSheetCellValue(cell)));
    if (header) headers.set(header, columnNumber);
  });
  const requiredHeaders = ["name", "sku", "type", "storeid"];
  const missingHeaders = requiredHeaders.filter(
    (header) => !headers.has(header),
  );
  if (missingHeaders.length) {
    throw new Error(
      `Missing required columns: ${missingHeaders.join(", ")}. Download the template for the correct format.`,
    );
  }

  const records: ProductSheetRecord[] = [];
  for (let rowNumber = 2; rowNumber <= worksheet.rowCount; rowNumber += 1) {
    const row = worksheet.getRow(rowNumber);
    const values: Record<string, unknown> = {};
    let hasData = false;
    for (const [header, columnNumber] of headers) {
      const field = productSheetColumns.find(
        (column) => normalizeSheetHeader(column.header) === header,
      )?.key;
      if (!field) continue;
      const value = getSheetCellValue(row.getCell(columnNumber));
      if (value !== "") hasData = true;
      values[field] = value;
    }
    if (!hasData) continue;

    const record: ProductSheetRecord = {
      rowNumber,
      name: sheetText(values.name),
      sku: sheetText(values.sku),
      type: sheetText(values.type),
      storeId: sheetText(values.storeId),
      stockQuantity:
        sheetNumber(values.stockQuantity ?? "", "Stock Quantity", rowNumber) ??
        0,
      lowStock: sheetNumber(values.lowStock ?? "", "Low Stock", rowNumber) ?? 0,
      basePrice:
        sheetNumber(values.basePrice ?? "", "Base Price", rowNumber) ?? 0,
      status: sheetText(values.status) || undefined,
      description: sheetText(values.description) || undefined,
      metaTitle: sheetText(values.metaTitle) || undefined,
      metaDescription: sheetText(values.metaDescription) || undefined,
      keywords: sheetText(values.keywords) || undefined,
      brandId: sheetText(values.brandId) || undefined,
      categoryId: sheetText(values.categoryId) || undefined,
      subCategoryId: sheetText(values.subCategoryId) || undefined,
      taxRateId: sheetText(values.taxRateId) || undefined,
    };

    if (values.discountPrice !== undefined && values.discountPrice !== "") {
      record.discountPrice = sheetNumber(
        values.discountPrice,
        "Discount Price",
        rowNumber,
      );
    }
    if (values.visible !== undefined && values.visible !== "") {
      const visibleValue = sheetText(values.visible).toLowerCase();
      if (!["true", "false", "1", "0"].includes(visibleValue)) {
        throw new Error(`Row ${rowNumber}: Visible must be TRUE or FALSE.`);
      }
      record.visible = visibleValue === "true" || visibleValue === "1";
    }
    records.push(record);
  }

  if (!records.length)
    throw new Error("No product rows were found in the workbook.");
  return records;
}

function getRequestErrorMessage(error: unknown, fallback: string) {
  if (typeof error === "object" && error !== null && "response" in error) {
    const response = (
      error as { response?: { data?: { message?: string | string[] } } }
    ).response;
    const message = response?.data?.message;
    if (message) return Array.isArray(message) ? message.join(", ") : message;
  }
  return error instanceof Error ? error.message : fallback;
}

export function ProductsTable({
  dashboard = false,
}: { dashboard?: boolean } = {}) {
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [page, setPage] = useState(0);
  const [rowsPerPage, setRowsPerPage] = useState(20);
  const [showDeleted, setShowDeleted] = useState(false);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [reloadVersion, setReloadVersion] = useState(0);
  const [spreadsheetBusy, setSpreadsheetBusy] = useState(false);
  const importInputRef = useRef<HTMLInputElement>(null);

  // Filters
  const [nameFilter, setNameFilter] = useState("");
  const [stockFilter, setStockFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");

  useEffect(() => {
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams({
          skip: String(page * rowsPerPage),
          take: dashboard ? "50" : String(rowsPerPage),
        });
        if (showDeleted) params.set("includeDeleted", "true");
        const res = await apiFetch.get(`/products?${params.toString()}`, {
          withCredentials: true,
        });
        const data = res.data as ProductListResponse;
        let items = Array.isArray(data?.data) ? data.data : [];

        if (dashboard) {
          items = items
            .filter((p) => Number(p.stockQuantity ?? p.stock) <= 5)
            .slice(0, 5);
        }
        if (nameFilter) {
          items = items.filter((p) =>
            p.name?.toLowerCase().includes(nameFilter.toLowerCase()),
          );
        }
        if (stockFilter === "in") {
          items = items.filter((p) => Number(p.stockQuantity ?? p.stock) > 5);
        } else if (stockFilter === "low") {
          items = items.filter(
            (p) =>
              Number(p.stockQuantity ?? p.stock) > 0 &&
              Number(p.stockQuantity ?? p.stock) <= 5,
          );
        } else if (stockFilter === "out") {
          items = items.filter((p) => Number(p.stockQuantity ?? p.stock) === 0);
        }
        if (statusFilter !== "all") {
          items = items.filter((p) => p.status === statusFilter);
        }

        setProducts(items);
        setTotal(data?.total || 0);
      } catch (err: unknown) {
        setError(getRequestErrorMessage(err, "Failed to fetch products"));
      } finally {
        setLoading(false);
      }
    }
    fetchProducts();
  }, [
    page,
    rowsPerPage,
    dashboard,
    nameFilter,
    stockFilter,
    statusFilter,
    showDeleted,
    reloadVersion,
  ]);

  const totalPages = Math.ceil(total / rowsPerPage);

  const handlePageChange = (newPage: number) => {
    if (newPage >= 0 && newPage < totalPages) {
      setSelectedIds([]);
      setPage(newPage);
    }
  };

  const handleRowsPerPageChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedIds([]);
    setRowsPerPage(Number(e.target.value));
    setPage(0);
  };

  const hasFilters =
    nameFilter !== "" || stockFilter !== "all" || statusFilter !== "all";
  const clearFilters = () => {
    setSelectedIds([]);
    setNameFilter("");
    setStockFilter("all");
    setStatusFilter("all");
    setPage(0);
  };
  const selectProduct = (id: string, selected: boolean) => {
    setSelectedIds((current) =>
      selected
        ? current.includes(id)
          ? current
          : [...current, id]
        : current.filter((selectedId) => selectedId !== id),
    );
  };
  const selectVisibleProducts = (selected: boolean) => {
    setSelectedIds(
      selected
        ? products
            .map((product) => product.id || product.product_uuid)
            .filter((id): id is string => Boolean(id))
        : [],
    );
  };
  const confirmAndDelete = async (ids: string[], permanent: boolean) => {
    if (!ids.length) return;
    const confirmation = await Swal.fire({
      icon: permanent ? "warning" : "question",
      title: permanent
        ? "Permanently delete products?"
        : "Move products to trash?",
      text: permanent
        ? `This permanently deletes ${ids.length} product${ids.length === 1 ? "" : "s"}. Products referenced in quotes cannot be permanently deleted.`
        : `${ids.length} product${ids.length === 1 ? "" : "s"} can be restored from trash later.`,
      showCancelButton: true,
      confirmButtonText: permanent ? "Permanently delete" : "Move to trash",
      confirmButtonColor: permanent ? "#dc2626" : "#31a69c",
    });
    if (!confirmation.isConfirmed) return;

    try {
      await apiFetch.delete("/products/bulk", {
        data: { ids, permanent },
        withCredentials: true,
      });
      setSelectedIds([]);
      setReloadVersion((version) => version + 1);
      await Swal.fire(
        permanent ? "Products deleted" : "Products moved to trash",
        `${ids.length} product${ids.length === 1 ? " was" : "s were"} ${permanent ? "permanently deleted" : "moved to trash"}.`,
        "success",
      );
    } catch (deleteError: unknown) {
      await Swal.fire(
        "Could not delete products",
        getRequestErrorMessage(deleteError, "Please try again."),
        "error",
      );
    }
  };
  const confirmAndRestore = async (ids: string[]) => {
    if (!ids.length) return;
    const confirmation = await Swal.fire({
      icon: "question",
      title: "Restore products?",
      text: `${ids.length} product${ids.length === 1 ? "" : "s"} will return to the active product list.`,
      showCancelButton: true,
      confirmButtonText: "Restore",
      confirmButtonColor: "#31a69c",
    });
    if (!confirmation.isConfirmed) return;

    try {
      await apiFetch.patch(
        "/products/bulk/restore",
        { ids },
        { withCredentials: true },
      );
      setSelectedIds([]);
      setReloadVersion((version) => version + 1);
      await Swal.fire("Products restored", "", "success");
    } catch (restoreError: unknown) {
      await Swal.fire(
        "Could not restore products",
        getRequestErrorMessage(restoreError, "Please try again."),
        "error",
      );
    }
  };
  const confirmAndPublish = async (product: ProductRecord) => {
    const id = product.product_uuid || product.id;
    if (!id || product.status !== "DRAFT") return;
    const confirmation = await Swal.fire({
      icon: "question",
      title: "Publish this product?",
      text: "This product will become visible to buyers in the marketplace.",
      showCancelButton: true,
      confirmButtonText: "Publish product",
      confirmButtonColor: "#31a69c",
    });
    if (!confirmation.isConfirmed) return;

    try {
      await apiFetch.put(
        `/products/${id}`,
        { status: "PUBLISHED" },
        { withCredentials: true },
      );
      setReloadVersion((version) => version + 1);
      await Swal.fire("Product published", "", "success");
    } catch (publishError: unknown) {
      await Swal.fire(
        "Could not publish product",
        getRequestErrorMessage(publishError, "Please try again."),
        "error",
      );
    }
  };
  const inputCls =
    "border border-slate-200 bg-white px-3 py-2 rounded-lg text-sm w-full focus:outline-none focus:ring-2 focus:ring-[#31a69c]/40 focus:border-[#31a69c]";

  const downloadProductTemplate = async () => {
    const { workbook } = await createProductWorkbook(true);
    const buffer = await workbook.xlsx.writeBuffer();
    const blob = new Blob([buffer], {
      type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "JamboBridge-product-import-template.xlsx";
    anchor.click();
    URL.revokeObjectURL(url);
  };

  const exportProducts = async () => {
    setSpreadsheetBusy(true);
    try {
      const pageSize = 100;
      let skip = 0;
      let totalCount = 0;
      const allProducts: ProductRecord[] = [];
      do {
        const response = await apiFetch.get(
          `/products?skip=${skip}&take=${pageSize}`,
          { withCredentials: true },
        );
        const pageData = response.data as ProductListResponse;
        const pageProducts = Array.isArray(pageData.data) ? pageData.data : [];
        allProducts.push(...pageProducts);
        totalCount = pageData.total ?? allProducts.length;
        skip += pageProducts.length;
        if (pageProducts.length === 0) break;
      } while (skip < totalCount);

      const { workbook, products: productSheet } =
        await createProductWorkbook();
      productSheet.addRows(
        allProducts.map((product) => ({
          name: product.name ?? "",
          sku: product.sku ?? "",
          type: product.type ?? "",
          storeId: product.storeId ?? "",
          stockQuantity: Number(product.stockQuantity ?? product.stock ?? 0),
          lowStock: Number(product.lowStock ?? 0),
          basePrice: product.basePrice ?? 0,
          discountPrice: product.discountPrice ?? "",
          status: product.status ?? "",
          description: product.description ?? "",
          metaTitle: product.metaTitle ?? "",
          metaDescription: product.metaDescription ?? "",
          keywords: product.keywords ?? "",
          visible: product.visible ?? true,
          brandId: product.brandId ?? "",
          categoryId: product.categoryId ?? "",
          subCategoryId: product.subCategoryId ?? "",
          taxRateId: product.taxRateId ?? "",
        })),
      );

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `JamboBridge-products-${new Date().toISOString().slice(0, 10)}.xlsx`;
      anchor.click();
      URL.revokeObjectURL(url);
    } catch (exportError: unknown) {
      await Swal.fire(
        "Could not export products",
        getRequestErrorMessage(exportError, "Please try again."),
        "error",
      );
    } finally {
      setSpreadsheetBusy(false);
    }
  };

  const importProducts = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setSpreadsheetBusy(true);
    try {
      const importedProducts = await parseProductWorkbook(file);
      const response = await apiFetch.post(
        "/products/import",
        { products: importedProducts },
        { withCredentials: true },
      );
      const result = response.data as {
        created: number;
        failed: number;
        errors: { row: number; sku: string; message: string }[];
      };
      setReloadVersion((version) => version + 1);
      const errorDetails = result.errors
        .slice(0, 10)
        .map(
          (failure) =>
            `Row ${failure.row} (${failure.sku || "no SKU"}): ${failure.message}`,
        )
        .join("\n");
      await Swal.fire({
        icon: result.failed ? "warning" : "success",
        title: "Product import complete",
        text: `${result.created} product${result.created === 1 ? "" : "s"} imported; ${result.failed} failed.${errorDetails ? `\n\n${errorDetails}` : ""}`,
      });
    } catch (importError: unknown) {
      await Swal.fire(
        "Could not import products",
        getRequestErrorMessage(
          importError,
          "Please check the workbook and try again.",
        ),
        "error",
      );
    } finally {
      setSpreadsheetBusy(false);
    }
  };

  const stockBadge = (qty: number) =>
    qty === 0
      ? "bg-red-50 text-red-600"
      : qty <= 5
        ? "bg-amber-50 text-amber-600"
        : "bg-emerald-50 text-emerald-600";

  return (
    <div className="bg-white rounded-xl border border-slate-100 shadow-sm overflow-hidden">
      {!dashboard && (
        <div className="p-4 border-b border-slate-100 flex flex-wrap gap-3 items-end">
          <div className="w-full sm:w-40">
            <label className="block text-xs font-medium mb-1 text-slate-500">
              Products
            </label>
            <select
              aria-label="Product list"
              value={showDeleted ? "trash" : "active"}
              onChange={(event) => {
                setSelectedIds([]);
                setShowDeleted(event.target.value === "trash");
                setPage(0);
              }}
              className={inputCls}
            >
              <option value="active">Active products</option>
              <option value="trash">Trash</option>
            </select>
          </div>
          <div className="flex-1 min-w-50">
            <label className="block text-xs font-medium mb-1 text-slate-500">
              Search
            </label>
            <input
              type="text"
              value={nameFilter}
              onChange={(e) => {
                setSelectedIds([]);
                setNameFilter(e.target.value);
              }}
              className={inputCls}
              placeholder="Search by product name"
            />
          </div>
          <div className="w-full sm:w-40">
            <label className="block text-xs font-medium mb-1 text-slate-500">
              Status
            </label>
            <select
              title="Product Status Filter"
              aria-label="Product Status Filter"
              value={statusFilter}
              onChange={(e) => {
                setSelectedIds([]);
                setStatusFilter(e.target.value);
              }}
              className={inputCls}
            >
              <option value="all">All statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PUBLISHED">Published</option>
            </select>
          </div>
          <div className="w-full sm:w-44">
            <label className="block text-xs font-medium mb-1 text-slate-500">
              Stock
            </label>
            <select
              title="Stock Status Filter"
              aria-label="Stock Status Filter"
              value={stockFilter}
              onChange={(e) => {
                setSelectedIds([]);
                setStockFilter(e.target.value);
              }}
              className={inputCls}
            >
              <option value="all">All stock levels</option>
              <option value="in">In stock</option>
              <option value="low">Low stock (≤5)</option>
              <option value="out">Out of stock</option>
            </select>
          </div>
          {!showDeleted && (
            <div className="flex flex-wrap items-center gap-2">
              <input
                ref={importInputRef}
                type="file"
                accept=".xlsx"
                className="hidden"
                onChange={(event) => void importProducts(event)}
              />
              <button
                type="button"
                disabled={spreadsheetBusy}
                onClick={() => importInputRef.current?.click()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Upload className="h-4 w-4" />
                Import Excel
              </button>
              <button
                type="button"
                disabled={spreadsheetBusy}
                onClick={() => void downloadProductTemplate()}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <FileSpreadsheet className="h-4 w-4" />
                Template
              </button>
              <button
                type="button"
                disabled={spreadsheetBusy}
                onClick={() => void exportProducts()}
                className="inline-flex items-center gap-2 rounded-lg bg-[#31a69c] px-3 py-2 text-sm font-medium text-white hover:bg-[#279086] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" />
                Export Excel
              </button>
            </div>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-sm text-slate-500 hover:text-[#31a69c] px-2 py-2"
            >
              Clear filters
            </button>
          )}
        </div>
      )}

      {!dashboard && selectedIds.length > 0 && (
        <div className="flex flex-wrap items-center gap-3 border-b border-slate-100 bg-slate-50 px-4 py-3">
          <span className="text-sm font-medium text-slate-700">
            {selectedIds.length} selected
          </span>
          {showDeleted ? (
            <>
              <button
                type="button"
                onClick={() => void confirmAndRestore(selectedIds)}
                className="inline-flex items-center gap-2 rounded-lg border border-emerald-200 bg-white px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-50"
              >
                <ArchiveRestore className="h-4 w-4" />
                Restore selected
              </button>
              <button
                type="button"
                onClick={() => void confirmAndDelete(selectedIds, true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Permanently delete selected
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void confirmAndDelete(selectedIds, false)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
              >
                <Trash2 className="h-4 w-4" />
                Move selected to trash
              </button>
              <button
                type="button"
                onClick={() => void confirmAndDelete(selectedIds, true)}
                className="inline-flex items-center gap-2 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50"
              >
                <Trash2 className="h-4 w-4" />
                Permanently delete selected
              </button>
            </>
          )}
        </div>
      )}

      {error && (
        <div className="m-4 p-3 rounded-lg bg-red-50 text-red-600 text-sm">
          {error}
        </div>
      )}
      {loading ? (
        <div className="p-4 space-y-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div
              key={i}
              className="h-14 bg-slate-100 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : products.length === 0 && !error ? (
        <div className="py-16 text-center">
          <p className="text-slate-700 font-medium">No products found</p>
          <p className="text-sm text-slate-400 mt-1">
            {hasFilters
              ? "Try adjusting your filters."
              : "Add your first product to get started."}
          </p>
        </div>
      ) : (
        <>
          <div className="hidden md:block overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 text-slate-500 text-xs uppercase tracking-wide">
                  {!dashboard && (
                    <th className="px-3 py-3 text-center">
                      <input
                        type="checkbox"
                        aria-label="Select all products on this page"
                        checked={
                          products.length > 0 &&
                          products.every((product) =>
                            selectedIds.includes(
                              product.id || product.product_uuid || "",
                            ),
                          )
                        }
                        onChange={(event) =>
                          selectVisibleProducts(event.target.checked)
                        }
                      />
                    </th>
                  )}
                  {productColumns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 font-semibold text-${col.align}`}
                    >
                      {col.label}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {products.map((row) => (
                  <ProductRow
                    key={row.id || row.product_uuid || row.sku}
                    name={row.name ?? ""}
                    sku={row.sku ?? ""}
                    status={row.status}
                    stock={row.stockQuantity ?? row.stock ?? 0}
                    price={
                      (row.discountPrice != null && row.discountPrice > 0
                        ? row.discountPrice
                        : row.basePrice) != null
                        ? `${row.currency || "TZS"} ${
                            row.discountPrice != null && row.discountPrice > 0
                              ? row.discountPrice
                              : row.basePrice
                          }`
                        : "N/A"
                    }
                    image={row.media?.[0]?.path}
                    product={row}
                    deleted={showDeleted}
                    selected={selectedIds.includes(
                      row.id || row.product_uuid || "",
                    )}
                    onSelect={!dashboard ? selectProduct : undefined}
                    onDelete={
                      !dashboard
                        ? (product) => {
                            const id = product.id || product.product_uuid;
                            if (id) {
                              void confirmAndDelete([id], showDeleted);
                            }
                          }
                        : undefined
                    }
                    onRestore={
                      !dashboard
                        ? (product) => {
                            const id = product.id || product.product_uuid;
                            if (id) void confirmAndRestore([id]);
                          }
                        : undefined
                    }
                    onPublish={
                      !dashboard && row.status === "DRAFT"
                        ? () => void confirmAndPublish(row)
                        : undefined
                    }
                  />
                ))}
              </tbody>
            </table>
          </div>

          <div className="md:hidden divide-y divide-slate-100">
            {products.map((row) => {
              const qty = Number(row.stockQuantity ?? row.stock ?? 0);
              const productId = row.id || row.product_uuid;
              return (
                <div
                  key={productId || row.sku}
                  className="p-4 flex gap-3 items-center"
                >
                  {!dashboard && (
                    <input
                      type="checkbox"
                      aria-label={`Select ${row.name}`}
                      checked={Boolean(
                        productId && selectedIds.includes(productId),
                      )}
                      onChange={(event) => {
                        if (productId) {
                          selectProduct(productId, event.target.checked);
                        }
                      }}
                    />
                  )}
                  {row.media?.[0] ? (
                    <img
                      src={`${process.env.NEXT_PUBLIC_BASE_API_URL}/uploads/${String(
                        row.media[0].thumb_path || row.media[0].path,
                      )
                        .replace(/\\/g, "/")
                        .replace(/^\/+/, "")}`}
                      alt={row.name ?? ""}
                      className="w-14 h-14 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-14 h-14 rounded-lg bg-slate-100" />
                  )}
                  <div className="flex-1 min-w-0">
                    {showDeleted ? (
                      <div className="font-medium text-slate-800 truncate">
                        {row.name ?? ""}
                      </div>
                    ) : productId ? (
                      <Link
                        href={`/products/${productId}/edit`}
                        className="block truncate font-medium text-slate-800"
                      >
                        {row.name ?? ""}
                      </Link>
                    ) : (
                      <div className="font-medium text-slate-800 truncate">
                        {row.name ?? ""}
                      </div>
                    )}
                    <div className="text-xs text-slate-400">SKU: {row.sku}</div>
                    <div className="flex gap-2 mt-1 text-xs">
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          row.status === "PUBLISHED"
                            ? "bg-emerald-50 text-emerald-600"
                            : "bg-amber-50 text-amber-600"
                        }`}
                      >
                        {row.status}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${stockBadge(qty)}`}
                      >
                        {qty} in stock
                      </span>
                    </div>
                  </div>
                  <div className="font-semibold text-slate-800 text-sm">
                    {(row.discountPrice != null && row.discountPrice > 0
                      ? row.discountPrice
                      : row.basePrice) != null
                      ? `${row.currency || "TZS"} ${
                          row.discountPrice != null && row.discountPrice > 0
                            ? row.discountPrice
                            : row.basePrice
                        }`
                      : "N/A"}
                  </div>
                  {!dashboard && productId && (
                    <div className="flex flex-col gap-1">
                      {!showDeleted && row.status === "DRAFT" && (
                        <button
                          type="button"
                          aria-label={`Publish ${row.name}`}
                          title="Publish product"
                          className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => void confirmAndPublish(row)}
                        >
                          <Upload className="h-4 w-4" />
                        </button>
                      )}
                      {showDeleted ? (
                        <button
                          type="button"
                          aria-label={`Restore ${row.name}`}
                          className="rounded-lg p-2 text-emerald-700 hover:bg-emerald-50"
                          onClick={() => void confirmAndRestore([productId])}
                        >
                          <ArchiveRestore className="h-4 w-4" />
                        </button>
                      ) : null}
                      <button
                        type="button"
                        aria-label={`${showDeleted ? "Permanently delete" : "Move to trash"} ${row.name}`}
                        className="rounded-lg p-2 text-red-600 hover:bg-red-50"
                        onClick={() =>
                          void confirmAndDelete([productId], showDeleted)
                        }
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}

      {!dashboard && (
        <div className="px-4 py-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-sm text-slate-500">
          <div>{total} total products</div>
          <div className="flex items-center gap-2">
            <label htmlFor="rows-per-page-select">Rows</label>
            <select
              id="rows-per-page-select"
              value={rowsPerPage}
              onChange={handleRowsPerPageChange}
              className="border border-slate-200 rounded-lg px-2 py-1"
            >
              {[10, 20, 50, 100].map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <button
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
              onClick={() => handlePageChange(page - 1)}
              disabled={page === 0}
            >
              Previous
            </button>
            <span>
              Page {page + 1} of {Math.max(totalPages, 1)}
            </span>
            <button
              className="px-3 py-1.5 border border-slate-200 rounded-lg disabled:opacity-40 hover:bg-slate-50"
              onClick={() => handlePageChange(page + 1)}
              disabled={page + 1 >= totalPages}
            >
              Next
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
