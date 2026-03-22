import { useState, useMemo, useEffect } from "react";
import { useParams, Link } from "react-router-dom";
import { motion } from "framer-motion";
import { SlidersHorizontal, X, Loader2 } from "lucide-react";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { ProductCard } from "@/components/product/ProductCard";
import { ShopifyProductCard } from "@/components/product/ShopifyProductCard";
import { ProductGridSkeleton } from "@/components/product/ProductCardSkeleton";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import { products, collections } from "@/data/products";
import { useCollectionProducts } from "@/hooks/useShopifyCollections";
import type { Product } from "@/types/product";

type SortOption = "featured" | "price-asc" | "price-desc" | "rating" | "newest";

const deityOptions = [
  { value: "ganesha", label: "Lord Ganesha" },
  { value: "krishna", label: "Lord Krishna" },
  { value: "shiva", label: "Lord Shiva" },
  { value: "ram", label: "Lord Ram" },
  { value: "hanuman", label: "Lord Hanuman" },
  { value: "lakshmi", label: "Goddess Lakshmi" },
  { value: "durga", label: "Goddess Durga" },
  { value: "saraswati", label: "Goddess Saraswati" },
];

// Slugs that should use static product data
const STATIC_SLUGS = ['led-frames', 'gift-sets'];
// Slugs that should use Shopify product data
const SHOPIFY_SLUGS = ['crystal-lamps', 'deity-lamps', 'galaxy-collection', 'accessories', 'all'];

// Get min and max prices from products
const allPrices = products.map(p => p.price);
const MIN_PRICE = Math.min(...allPrices);
const MAX_PRICE = Math.max(...allPrices);

// Map collection slugs to product categories for static data
const collectionToCategoryMap: Record<string, string | string[]> = {
  'led-frames': 'led-frame',
  'crystal-lamps': ['deity', 'galaxy'],
  'gift-sets': 'gift-set',
  'deity-lamps': ['deity', 'led-frame'],
  'galaxy-collection': 'galaxy',
  'accessories': 'accessories',
};

const Collection = () => {
  const { slug } = useParams<{ slug: string }>();
  const [sortBy, setSortBy] = useState<SortOption>("featured");
  const [selectedDeities, setSelectedDeities] = useState<string[]>([]);
  const [inStockOnly, setInStockOnly] = useState(false);
  const [priceRange, setPriceRange] = useState<[number, number]>([MIN_PRICE, MAX_PRICE]);
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const isStaticSlug = slug && STATIC_SLUGS.includes(slug);
  const isShopifySlug = !isStaticSlug;
  
  // Fetch Shopify products for crystal lamp collections
  const { products: shopifyProducts, isLoading: shopifyLoading } = useCollectionProducts(
    isShopifySlug ? (slug || 'all') : 'skip'
  );

  // Static loading simulation for static slugs
  const [staticLoading, setStaticLoading] = useState(true);
  useEffect(() => {
    setStaticLoading(true);
    const timer = setTimeout(() => setStaticLoading(false), 500);
    return () => clearTimeout(timer);
  }, [slug]);

  const isLoading = isStaticSlug ? staticLoading : shopifyLoading;

  const collection = collections.find((c) => c.slug === slug);
  
  // Collection metadata with fallbacks
  const collectionMeta = useMemo(() => {
    if (collection) {
      return { name: collection.name, description: collection.description };
    }
    // Fallback names for common slugs
    const fallbacks: Record<string, { name: string; description: string }> = {
      'led-frames': { name: 'LED Photo Frames', description: 'Divine deity LED photo frames with warm golden glow for meditation & devotion' },
      'crystal-lamps': { name: '3D Crystal Lamps', description: 'Precision-engraved deity crystal lamps with illuminated LED bases' },
      'gift-sets': { name: 'Premium Gift Sets', description: 'Curated Diwali & festive gift boxes with LED frames, crystals & more' },
      'all': { name: 'All Products', description: 'Browse our complete collection of sacred lamps and frames' },
    };
    return fallbacks[slug || ''] || { name: 'All Products', description: 'Browse our complete collection' };
  }, [slug, collection]);

  // Filter static products
  const filteredStaticProducts = useMemo(() => {
    if (!isStaticSlug) return [];
    let result = [...products];
    
    if (slug && slug !== "all") {
      const mapped = collectionToCategoryMap[slug] || slug;
      if (Array.isArray(mapped)) {
        result = result.filter((p) => mapped.includes(p.category));
      } else {
        result = result.filter((p) => p.category === mapped);
      }
    }
    
    if (selectedDeities.length > 0) {
      result = result.filter((p) => p.deity && selectedDeities.includes(p.deity));
    }
    result = result.filter((p) => p.price >= priceRange[0] && p.price <= priceRange[1]);
    if (inStockOnly) {
      result = result.filter((p) => p.inStock);
    }
    
    switch (sortBy) {
      case "price-asc": result.sort((a, b) => a.price - b.price); break;
      case "price-desc": result.sort((a, b) => b.price - a.price); break;
      case "rating": result.sort((a, b) => b.rating - a.rating); break;
      case "newest": result.reverse(); break;
      default: break;
    }
    
    return result;
  }, [slug, isStaticSlug, selectedDeities, inStockOnly, priceRange, sortBy]);

  const totalProductCount = isStaticSlug ? filteredStaticProducts.length : shopifyProducts.length;

  const handleDeityToggle = (deity: string) => {
    setSelectedDeities((prev) =>
      prev.includes(deity) ? prev.filter((d) => d !== deity) : [...prev, deity]
    );
  };

  const clearFilters = () => {
    setSelectedDeities([]);
    setInStockOnly(false);
    setPriceRange([MIN_PRICE, MAX_PRICE]);
    setSortBy("featured");
  };

  const isPriceFiltered = priceRange[0] !== MIN_PRICE || priceRange[1] !== MAX_PRICE;
  const hasActiveFilters = selectedDeities.length > 0 || inStockOnly || isPriceFiltered;

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const FilterContent = () => (
    <div className="space-y-6">
      {isStaticSlug && (
        <div>
          <h3 className="font-medium text-foreground mb-3">Price Range</h3>
          <div className="px-1">
            <Slider
              value={priceRange}
              onValueChange={(value) => setPriceRange(value as [number, number])}
              min={MIN_PRICE}
              max={MAX_PRICE}
              step={100}
              className="mb-4"
            />
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">{formatPrice(priceRange[0])}</span>
              <span className="text-muted-foreground">{formatPrice(priceRange[1])}</span>
            </div>
          </div>
        </div>
      )}

      <div>
        <h3 className="font-medium text-foreground mb-3">Deity</h3>
        <div className="space-y-2">
          {deityOptions.map((deity) => (
            <div key={deity.value} className="flex items-center gap-2">
              <Checkbox
                id={`deity-${deity.value}`}
                checked={selectedDeities.includes(deity.value)}
                onCheckedChange={() => handleDeityToggle(deity.value)}
              />
              <label htmlFor={`deity-${deity.value}`} className="text-sm text-muted-foreground cursor-pointer">
                {deity.label}
              </label>
            </div>
          ))}
        </div>
      </div>
      
      {isStaticSlug && (
        <div>
          <h3 className="font-medium text-foreground mb-3">Availability</h3>
          <div className="flex items-center gap-2">
            <Checkbox
              id="in-stock"
              checked={inStockOnly}
              onCheckedChange={(checked) => setInStockOnly(!!checked)}
            />
            <label htmlFor="in-stock" className="text-sm text-muted-foreground cursor-pointer">
              In Stock Only
            </label>
          </div>
        </div>
      )}
      
      {hasActiveFilters && (
        <Button variant="outline" size="sm" onClick={clearFilters} className="w-full">
          Clear All Filters
        </Button>
      )}
    </div>
  );

  return (
    <div className="min-h-screen bg-background">
      <Header />
      
      <main className="container px-4 py-4 sm:py-8">
        {/* Breadcrumb */}
        <Breadcrumb className="mb-4 sm:mb-8">
          <BreadcrumbList className="text-xs sm:text-sm">
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/">Home</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbItem>
              <BreadcrumbLink asChild>
                <Link to="/collections">Collections</Link>
              </BreadcrumbLink>
            </BreadcrumbItem>
            {slug && (
              <>
                <BreadcrumbSeparator />
                <BreadcrumbItem>
                  <BreadcrumbPage>{collectionMeta.name}</BreadcrumbPage>
                </BreadcrumbItem>
              </>
            )}
          </BreadcrumbList>
        </Breadcrumb>
        
        {/* Page Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center mb-8 sm:mb-12"
        >
          <h1 className="font-serif text-2xl sm:text-3xl md:text-4xl lg:text-5xl font-bold text-foreground mb-3 sm:mb-4">
            {collectionMeta.name}
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-2xl mx-auto">
            {collectionMeta.description}
          </p>
        </motion.div>
        
        {/* Toolbar */}
        <div className="flex items-center justify-between gap-4 mb-6 sm:mb-8 pb-4 border-b border-border/50">
          <p className="text-sm text-muted-foreground">
            {totalProductCount} products
          </p>
          
          <div className="flex items-center gap-3">
            <Sheet open={mobileFiltersOpen} onOpenChange={setMobileFiltersOpen}>
              <SheetTrigger asChild>
                <Button variant="outline" size="sm" className="lg:hidden gap-2">
                  <SlidersHorizontal className="h-4 w-4" />
                  Filters
                  {hasActiveFilters && (
                    <span className="ml-1 h-5 w-5 rounded-full bg-primary text-primary-foreground text-xs flex items-center justify-center">
                      {selectedDeities.length + (inStockOnly ? 1 : 0) + (isPriceFiltered ? 1 : 0)}
                    </span>
                  )}
                </Button>
              </SheetTrigger>
              <SheetContent side="left">
                <SheetHeader>
                  <SheetTitle>Filters</SheetTitle>
                </SheetHeader>
                <div className="mt-6">
                  <FilterContent />
                </div>
              </SheetContent>
            </Sheet>
            
            <Select value={sortBy} onValueChange={(value) => setSortBy(value as SortOption)}>
              <SelectTrigger className="w-[160px]">
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="featured">Featured</SelectItem>
                <SelectItem value="price-asc">Price: Low to High</SelectItem>
                <SelectItem value="price-desc">Price: High to Low</SelectItem>
                <SelectItem value="rating">Highest Rated</SelectItem>
                <SelectItem value="newest">Newest</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        
        {/* Main Content */}
        <div className="flex gap-8">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 flex-shrink-0">
            <div className="sticky top-24">
              <h2 className="font-semibold text-foreground mb-4">Filters</h2>
              <FilterContent />
            </div>
          </aside>
          
          {/* Product Grid */}
          <div className="flex-1">
            {isLoading ? (
              <ProductGridSkeleton count={6} />
            ) : isStaticSlug ? (
              // Static products (LED frames, gift sets)
              filteredStaticProducts.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                  {filteredStaticProducts.map((product, index) => (
                    <ProductCard key={product.id} product={product} index={index} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <p className="text-lg text-muted-foreground mb-4">No products match your filters</p>
                  <Button variant="outline" onClick={clearFilters}>Clear Filters</Button>
                </div>
              )
            ) : (
              // Shopify products (crystal lamps, etc.)
              shopifyProducts.length > 0 ? (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4 md:gap-6">
                  {shopifyProducts.map((product, index) => (
                    <ShopifyProductCard key={product.node.id} product={product} index={index} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-16">
                  <p className="text-lg text-muted-foreground mb-4">No products found</p>
                  <Button asChild variant="outline">
                    <Link to="/collections">Browse All Collections</Link>
                  </Button>
                </div>
              )
            )}
          </div>
        </div>
      </main>
      
      <Footer />
    </div>
  );
};

export default Collection;
