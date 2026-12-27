import { useCallback, useRef, useState, useEffect } from "react";
import { fetchStores, createStore } from "../../api/proxy/store";
import { fetchBrands, createBrand } from "../../api/proxy/brand";
import { fetchCategories, createCategory } from "../../api/proxy/category";
import { StoreSelect } from "./StoreSelect";
import { BrandSelect } from "./BrandSelect";
import { CategorySelect } from "./CategorySelect";
import { SubcategorySelect } from "./SubcategorySelect";
import {
  fetchSubCategories,
  createSubCategory,
} from "../../api/proxy/subcategory";
import { Modal } from "../../components/Ui/Modal";
import { SimpleForm } from "../../components/Ui/SimpleForm";
import { RichTextEditor } from "../../components/Ui/RichTextEditor";
import type { Store } from "../../api/proxy/store";

interface ProductInfoSectionProps {
  name: string;
  setName: (v: string) => void;
  sku: string;
  setSku: (v: string) => void;
  type: string;
  setType: (v: string) => void;
  description: string;
  setDescription: (v: string) => void;
  selectedStore: string;
  setSelectedStore: (v: string) => void;
  selectedBrand: string;
  setSelectedBrand: (v: string) => void;
  selectedCategory: string;
  setSelectedCategory: (v: string) => void;
  selectedSubCategory: string;
  setSelectedSubCategory: (v: string) => void;
  stores: Store[];
  setStores: (v: Store[]) => void;
  brands: Brand[];
  setBrands: (v: Brand[]) => void;
  categories: Category[];
  setCategories: (v: Category[]) => void;
  subCategories: SubCategory[];
  setSubCategories: (v: SubCategory[]) => void;
  isUploadingMedia: boolean;
}

// Types
interface Brand {
  id: string;
  name: string;
}
interface Category {
  id: string;
  name: string;
}
interface SubCategory {
  id: string;
  name: string;
  categoryId: string;
}

export function ProductInfoSection({
  name,
  setName,
  sku,
  setSku,
  type,
  setType,
  description,
  setDescription,
  selectedStore,
  setSelectedStore,
  selectedBrand,
  setSelectedBrand,
  selectedCategory,
  setSelectedCategory,
  selectedSubCategory,
  setSelectedSubCategory,
  stores,
  setStores,
  brands,
  setBrands,
  categories,
  setCategories,
  subCategories,
  setSubCategories,
  isUploadingMedia,
}: ProductInfoSectionProps) {
  // Modals
  const [showBrandModal, setShowBrandModal] = useState<boolean>(false);
  const [showCategoryModal, setShowCategoryModal] = useState<boolean>(false);
  const [showSubCategoryModal, setShowSubCategoryModal] =
    useState<boolean>(false);
  const [showStoreModal, setShowStoreModal] = useState<boolean>(false);

  // Defaults are only applied while nothing is selected, using the latest
  // value so a product loaded in the meantime is never overwritten.
  const latest = useRef({
    store: selectedStore,
    brand: selectedBrand,
    category: selectedCategory,
    sub: selectedSubCategory,
  });
  useEffect(() => {
    latest.current = {
      store: selectedStore,
      brand: selectedBrand,
      category: selectedCategory,
      sub: selectedSubCategory,
    };
  }, [selectedBrand, selectedCategory, selectedStore, selectedSubCategory]);

  // Load stores for the current user's company
  const loadStores = useCallback(async () => {
    try {
      const storesData = await fetchStores();
      setStores(storesData);
      if (storesData.length > 0 && !latest.current.store) {
        setSelectedStore(storesData[0].id);
      }
    } catch {}
  }, [setSelectedStore, setStores]);

  // Load brands from backend
  const loadBrands = useCallback(async () => {
    try {
      const brands = await fetchBrands();
      setBrands(brands);
      if (brands.length > 0 && !latest.current.brand)
        setSelectedBrand(brands[0].id);
    } catch {}
  }, [setBrands, setSelectedBrand]);
  // Load categories from backend
  const loadCategories = useCallback(async () => {
    try {
      const categories = await fetchCategories();
      setCategories(categories);
      if (categories.length > 0 && !latest.current.category)
        setSelectedCategory(categories[0].id);
    } catch {}
  }, [setCategories, setSelectedCategory]);
  // Load subcategories from backend
  const loadSubCategories = useCallback(
    async (categoryId?: string) => {
      try {
        const subcategories = await fetchSubCategories(categoryId);
        setSubCategories(subcategories);
        if (subcategories.length > 0 && !latest.current.sub)
          setSelectedSubCategory(subcategories[0].id);
      } catch {}
    },
    [setSelectedSubCategory, setSubCategories],
  );

  useEffect(() => {
    void loadStores();
    void loadBrands();
    void loadCategories();
  }, [loadBrands, loadCategories, loadStores]);

  useEffect(() => {
    if (selectedCategory) {
      void loadSubCategories(selectedCategory);
    } else {
      setSubCategories([]);
      setSelectedSubCategory("");
    }
  }, [
    loadSubCategories,
    selectedCategory,
    setSelectedSubCategory,
    setSubCategories,
  ]);

  // Inline creation handlers
  const handleSaveBrand = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newBrand = await createBrand({ name: value });
      await loadBrands();
      setSelectedBrand(newBrand.id);
    } catch (err) {
      throw err;
    }
  };
  const handleSaveCategory = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newCategory = await createCategory({ name: value });
      await loadCategories();
      setSelectedCategory(newCategory.id);
      setSelectedSubCategory("");
      await loadSubCategories(newCategory.id);
    } catch (err) {
      throw err;
    }
  };
  const handleSaveSubCategory = async (
    nameValue: string,
    categoryId: string,
  ) => {
    const value = nameValue.trim();
    if (!value || !categoryId) return;
    try {
      const newSubCategory = await createSubCategory({
        name: value,
        categoryId,
      });
      await loadSubCategories(categoryId);
      setSelectedSubCategory(newSubCategory.id);
    } catch (err) {
      throw err;
    }
  };
  const handleSaveStore = async (nameValue: string) => {
    const value = nameValue.trim();
    if (!value) return;
    try {
      const newStore = await createStore({ name: value });
      await loadStores();
      setSelectedStore(newStore.id);
    } catch (err) {
      throw err;
    }
  };

  return (
    <section className="card">
      <h2 className="section-title">Product Information</h2>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label htmlFor="name" className="form-label">
            Product Name
          </label>
          <input
            id="name"
            name="name"
            type="text"
            className="form-input"
            placeholder="e.g. Organic Coffee Beans"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="sku" className="form-label">
            SKU
          </label>
          <input
            id="sku"
            name="sku"
            type="text"
            className="form-input"
            placeholder="e.g. SKU-12345"
            value={sku}
            onChange={(e) => setSku(e.target.value)}
            required
          />
        </div>
        <div>
          <label htmlFor="type" className="form-label">
            Type
          </label>
          <select
            id="type"
            name="type"
            className="form-select"
            value={type}
            onChange={(e) => setType(e.target.value)}
            required
          >
            <option value="">Select type</option>
            <option value="product">Physical</option>
            <option value="document">Digital</option>
            <option value="profile">Service</option>
          </select>
        </div>
      </div>
      {/* Store, Brand, Category, Subcategory Selects */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
        <StoreSelect
          value={selectedStore}
          onChange={setSelectedStore}
          options={stores.map((s) => ({ id: s.id, name: s.name }))}
          disabled={isUploadingMedia}
          onAdd={() => setShowStoreModal(true)}
        />
        <BrandSelect
          value={selectedBrand}
          onChange={setSelectedBrand}
          options={brands.map((b) => ({ id: b.id, name: b.name }))}
          disabled={isUploadingMedia}
          onAdd={() => setShowBrandModal(true)}
        />
        <CategorySelect
          value={selectedCategory}
          onChange={(value) => {
            setSelectedCategory(value);
            setSelectedSubCategory("");
          }}
          options={categories.map((c) => ({ id: c.id, name: c.name }))}
          disabled={isUploadingMedia}
          onAdd={() => setShowCategoryModal(true)}
        />
        <SubcategorySelect
          value={selectedSubCategory}
          onChange={setSelectedSubCategory}
          options={subCategories.map((sc) => ({ id: sc.id, name: sc.name }))}
          disabled={isUploadingMedia || !selectedCategory}
          onAdd={() => setShowSubCategoryModal(true)}
        />
      </div>

      <div className="mt-4">
        <label htmlFor="description" className="form-label">
          Description
        </label>
        <RichTextEditor
          ariaLabel="Description"
          value={description}
          onChange={setDescription}
          placeholder="Write a clear, detailed product description..."
          minHeightClassName="min-h-32"
        />
      </div>
      {/* Modals */}
      {showBrandModal && (
        <Modal title="Add New Brand" onClose={() => setShowBrandModal(false)}>
          <SimpleForm
            label="Brand Name"
            placeholder="e.g. JamboBridge Originals"
            onSave={async (value) => {
              await handleSaveBrand(value);
              setShowBrandModal(false);
            }}
          />
        </Modal>
      )}
      {showCategoryModal && (
        <Modal
          title="Add New Category"
          onClose={() => setShowCategoryModal(false)}
        >
          <SimpleForm
            label="Category Name"
            placeholder="e.g. Beverages"
            onSave={async (value) => {
              await handleSaveCategory(value);
              setShowCategoryModal(false);
            }}
          />
        </Modal>
      )}
      {showSubCategoryModal && (
        <Modal
          title="Add New Subcategory"
          onClose={() => setShowSubCategoryModal(false)}
        >
          <SimpleForm
            label="Subcategory Name"
            placeholder="e.g. Coffee"
            disabled={!selectedCategory}
            helperText={
              !selectedCategory ? "Select a category first" : undefined
            }
            onSave={async (value) => {
              await handleSaveSubCategory(value, selectedCategory);
              setShowSubCategoryModal(false);
            }}
          />
        </Modal>
      )}
      {showStoreModal && (
        <Modal title="Add New Store" onClose={() => setShowStoreModal(false)}>
          <SimpleForm
            label="Store Name"
            placeholder="e.g. Downtown Outlet"
            onSave={async (value) => {
              await handleSaveStore(value);
              setShowStoreModal(false);
            }}
          />
        </Modal>
      )}
    </section>
  );
}
