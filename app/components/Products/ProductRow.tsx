import { ArchiveRestore, Eye, Pencil, Send, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";

export interface ProductRowData {
  id?: string;
  product_uuid?: string;
}

interface ProductRowProps {
  image?: string;
  name: string;
  sku: string;
  status?: string;
  stock: number | string;
  price: string;
  product: ProductRowData;
  deleted?: boolean;
  selected?: boolean;
  onSelect?: (id: string, selected: boolean) => void;
  onDelete?: (product: ProductRowData) => void;
  onRestore?: (product: ProductRowData) => void;
  onPublish?: (product: ProductRowData) => void;
}

const BASE_API_URL = process.env.NEXT_PUBLIC_BASE_API_URL;

export function ProductRow({
  image,
  name,
  sku,
  status,
  stock,
  price,
  product,
  deleted = false,
  selected = false,
  onSelect,
  onDelete,
  onRestore,
  onPublish,
}: ProductRowProps) {
  const router = useRouter();
  const productId = product?.id || product?.product_uuid;
  const handleEdit = () => {
    if (productId) router.push(`/products/${productId}/edit`);
  };
  const handleView = () => {
    if (productId) router.push(`/products/${productId}`);
  };

  // Normalize image path to avoid double slashes and handle non-string values
  let normalizedImage: string | undefined;
  if (typeof image === "string") {
    // Replace backslashes with forward slashes for URLs
    normalizedImage = image
      .replace(/\\/g, "/")
      .replace(/^\\+/, "")
      .replace(/^\/+/, "");
  } else {
    normalizedImage = undefined;
  }
  const imageUrl = normalizedImage
    ? `${BASE_API_URL}/uploads/${normalizedImage}`
    : undefined;

  // Fallback handler for broken images
  const handleImgError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
    e.currentTarget.src = "/images/placeholder.png"; // Make sure you have a placeholder image in public/images
    e.currentTarget.alt = "Image not found";
  };

  return (
    <tr className="hover:bg-slate-50/70 transition">
      {onSelect && productId && (
        <td className="px-3 py-3 text-center">
          <input
            type="checkbox"
            aria-label={`Select ${name}`}
            checked={selected}
            onChange={(event) => onSelect(productId, event.target.checked)}
          />
        </td>
      )}
      <td className="px-4 py-3 text-center">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={name}
            className="w-11 h-11 object-cover rounded-lg border border-slate-100 mx-auto"
            loading="lazy"
            onError={handleImgError}
          />
        ) : (
          <div className="w-11 h-11 rounded-lg bg-slate-100 mx-auto" />
        )}
      </td>
      <td className="px-4 py-3 text-left font-medium text-slate-800">{name}</td>
      <td className="px-4 py-3 text-left text-sm text-slate-500">{sku}</td>
      <td className="px-4 py-3 text-center">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${status === "DRAFT" ? "bg-amber-50 text-amber-600" : status === "PUBLISHED" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-600"}`}
        >
          {status || "—"}
        </span>
      </td>
      <td className="px-4 py-3 text-right">
        <span
          className={`inline-block px-2.5 py-0.5 rounded-full text-xs font-medium ${
            Number(stock) === 0
              ? "bg-red-50 text-red-600"
              : Number(stock) <= 5
                ? "bg-amber-50 text-amber-600"
                : "bg-emerald-50 text-emerald-600"
          }`}
        >
          {stock}
        </span>
      </td>
      <td className="px-4 py-3 text-right font-semibold text-slate-800">
        {price}
      </td>
      <td className="px-4 py-3">
        <div className="flex justify-center gap-1">
          {!deleted && (
            <>
              {status === "DRAFT" && onPublish && (
                <button
                  className="p-2 rounded-lg text-emerald-700 hover:bg-emerald-50"
                  title="Publish product"
                  aria-label={`Publish ${name}`}
                  onClick={() => onPublish(product)}
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
              <button
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                title="View"
                onClick={handleView}
              >
                <Eye className="w-4 h-4" />
              </button>
              <button
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 hover:text-[#31a69c]"
                title="Edit"
                onClick={handleEdit}
              >
                <Pencil className="w-4 h-4" />
              </button>
            </>
          )}
          {deleted && onRestore && (
            <button
              className="p-2 rounded-lg text-slate-500 hover:bg-emerald-50 hover:text-emerald-700"
              title="Restore product"
              aria-label={`Restore ${name}`}
              onClick={() => onRestore(product)}
            >
              <ArchiveRestore className="w-4 h-4" />
            </button>
          )}
          {onDelete && (
            <button
              className="p-2 rounded-lg text-slate-500 hover:bg-red-50 hover:text-red-500"
              title={deleted ? "Permanently delete" : "Move to trash"}
              aria-label={`${deleted ? "Permanently delete" : "Move to trash"} ${name}`}
              onClick={() => onDelete(product)}
            >
              <Trash2 className="w-4 h-4" />
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}
