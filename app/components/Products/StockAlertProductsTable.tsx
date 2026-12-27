"use client";
import { useEffect, useState } from "react";
import { apiFetch } from "../../api/client";
import { Table } from "../Ui/Table";
import { ProductRow } from "./ProductRow";
import React from "react";
import Link from "next/link";

const productColumns = [
  { key: "image", label: "Image", align: "center" as const },
  { key: "name", label: "Name", align: "left" as const },
  { key: "sku", label: "SKU", align: "left" as const },
  { key: "stock", label: "Stock", align: "right" as const },
  { key: "price", label: "Price", align: "right" as const },
  { key: "actions", label: "Actions", align: "center" as const },
];

export function StockAlertProductsTable() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    async function fetchProducts() {
      setLoading(true);
      setError(null);
      try {
        // Fetch enough products to filter for stock alerts
        const params = new URLSearchParams({
          skip: "0",
          take: "50",
        });
        const res = await apiFetch.get(`/products?${params.toString()}`, {
          withCredentials: true,
        });
        let items = Array.isArray(res.data?.data) ? res.data.data : [];
        // Filter for stock alert (stock <= 5)
        items = items.filter((p: any) => (p.stockQuantity ?? p.stock) <= 5);
        items = items.slice(0, 5); // Limit to 5
        if (active) setProducts(items);
      } catch (err: any) {
        if (active) setError(err.message || "Failed to fetch products");
      } finally {
        if (active) setLoading(false);
      }
    }
    fetchProducts();
    return () => {
      active = false;
    };
  }, []);

  return (
    <div>
      <Table
        title="Stock Alerts"
        columns={productColumns}
        rows={products}
        renderRow={(row: any) => (
          <ProductRow
            key={row.id || row.sku}
            image={row.image || row.media}
            name={row.name}
            sku={row.sku}
            stock={row.stockQuantity ?? row.stock}
            price={
              row.basePrice != null
                ? `${row.currency || "KES"} ${row.basePrice}`
                : "N/A"
            }
            product={row}
          />
        )}
        // No footer or pagination for alerts
      />
    </div>
  );
}
