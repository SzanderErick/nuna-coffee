'use client';

import { useMemo, useState } from 'react';
import { COPY } from '@/lib/copy/es-BO';
import { normalizeSearchText } from '@/lib/domain/normalizers';
import { ErrorState } from '@/components/ui/ErrorState';
import { EmptyState } from '@/components/ui/EmptyState';
import { Skeleton } from '@/components/ui/Skeleton';
import { Button } from '@/components/ui/Button';
import { useMenu } from '../catalog.hooks';
import type { PublicProduct } from '../catalog.types';
import { StoreHeader } from './StoreHeader';
import { StoreStatusBanner } from './StoreStatusBanner';
import { CategoryTabs } from './CategoryTabs';
import { SearchBar } from './SearchBar';
import { ProductCard } from './ProductCard';
import { ProductDetailDialog, type ConfiguredProductInput } from './ProductDetailDialog';
import { CartDrawer } from '@/modules/cart/components/CartDrawer';
import { selectCartCount, useCartStore } from '@/modules/cart/cart.store';

export function MenuPage() {
  const { data, isLoading, isError, refetch } = useMenu();
  const [categoryId, setCategoryId] = useState('all');
  const [search, setSearch] = useState('');
  const [selectedProduct, setSelectedProduct] = useState<PublicProduct | null>(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [cartNotice, setCartNotice] = useState<string | null>(null);

  const cartCount = useCartStore(selectCartCount);
  const addItem = useCartStore((state) => state.addItem);

  const filteredCategories = useMemo(() => {
    if (!data) return [];
    const term = normalizeSearchText(search);
    return data.categories
      .filter((category) => categoryId === 'all' || category.id === categoryId)
      .map((category) => ({
        ...category,
        products: category.products.filter((product) => {
          if (!term) return true;
          const haystack = normalizeSearchText(`${product.name} ${product.description ?? ''}`);
          return haystack.includes(term);
        }),
      }));
  }, [data, categoryId, search]);

  const hasResults = filteredCategories.some((category) => category.products.length > 0);

  const handleAddToCart = (input: ConfiguredProductInput) => {
    const result = addItem(input);
    if (!result.ok) {
      setCartNotice(COPY.cart.lineLimitReached);
      return;
    }
    setCartNotice(`${input.productName} se agregó al carrito.`);
  };

  return (
    <div className="min-h-dvh">
      <StoreHeader cartCount={cartCount} onOpenCart={() => setCartOpen(true)} />
      <main id="contenido" className="mx-auto flex max-w-5xl flex-col gap-5 px-4 py-5">
        {isLoading ? (
          <div className="flex flex-col gap-4" aria-busy="true" aria-label={COPY.menu.loadingMenu}>
            <Skeleton className="h-44 w-full" />
            <Skeleton className="h-12 w-full" />
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
              <Skeleton className="h-64 w-full" />
            </div>
          </div>
        ) : isError || !data ? (
          <div>
            <p className="mb-3 text-sm text-stone-700">{COPY.menu.menuError}</p>
            <ErrorState message={COPY.menu.menuError} onRetry={() => void refetch()} />
          </div>
        ) : (
          <>
            <StoreStatusBanner store={data.store} />
            <div className="flex flex-col gap-3">
              <SearchBar value={search} onChange={setSearch} />
              <CategoryTabs
                categories={data.categories}
                selected={categoryId}
                onSelect={setCategoryId}
              />
            </div>

            {cartNotice ? (
              <p role="status" aria-live="polite" className="rounded-lg bg-green-50 px-4 py-2 text-sm text-green-900">
                {cartNotice}
              </p>
            ) : null}

            {!hasResults ? (
              <EmptyState
                title={COPY.menu.emptySearch}
                action={
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => {
                      setSearch('');
                      setCategoryId('all');
                    }}
                  >
                    {COPY.menu.clearSearch}
                  </Button>
                }
              />
            ) : (
              <div className="flex flex-col gap-8">
                {filteredCategories.map((category) =>
                  category.products.length === 0 ? null : (
                    <section key={category.id} aria-labelledby={`category-${category.id}`}>
                      <h2 id={`category-${category.id}`} className="mb-3 text-xl font-bold">
                        {category.name}
                      </h2>
                      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {category.products.map((product) => (
                          <ProductCard
                            key={product.id}
                            product={product}
                            onSelect={(selected) => setSelectedProduct(selected)}
                          />
                        ))}
                      </div>
                    </section>
                  ),
                )}
              </div>
            )}
          </>
        )}
      </main>

      <ProductDetailDialog
        product={selectedProduct}
        open={selectedProduct !== null}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
        onAddToCart={handleAddToCart}
      />
      <CartDrawer open={cartOpen} onOpenChange={setCartOpen} />
    </div>
  );
}
