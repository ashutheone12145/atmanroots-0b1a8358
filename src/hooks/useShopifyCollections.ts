import { useState, useEffect, useMemo } from 'react';
import { fetchProducts, ShopifyProduct } from '@/lib/shopify';
import type { Collection } from '@/types/product';
import ledFrameImg from '@/assets/categories/led-photo-frames.jpg';
import shivaPoojaRoom from '@/assets/lifestyle/shiva-pooja-room.jpg';
import ganeshaGiftFrame from '@/assets/lifestyle/ganesha-gift-frame.jpg';

// Static collection definitions that map to Shopify product types/tags
const COLLECTION_DEFINITIONS = [
  {
    id: 'led-frames',
    name: 'LED Photo Frames',
    slug: 'led-frames',
    description: 'Divine deity LED photo frames with warm golden glow for meditation & devotion',
    fallbackImage: ledFrameImg,
    query: 'product_type:led-frame OR tag:led-frame',
  },
  {
    id: 'crystal-lamps',
    name: '3D Crystal Lamps',
    slug: 'crystal-lamps',
    description: 'Precision-engraved deity crystal lamps with illuminated LED bases',
    fallbackImage: shivaPoojaRoom,
    query: 'product_type:deity OR tag:deity',
  },
  {
    id: 'gift-sets',
    name: 'Premium Gift Sets',
    slug: 'gift-sets',
    description: 'Curated Diwali & festive gift boxes with LED frames, crystals & more',
    fallbackImage: ganeshaGiftFrame,
    query: 'product_type:gift-set OR tag:gift-set',
  },
  {
    id: 'deity-lamps',
    name: 'Sacred Deity Collection',
    slug: 'deity-lamps',
    description: 'Sacred crystal lamps featuring beloved Hindu deities',
    fallbackImage: shivaPoojaRoom,
    query: 'product_type:deity OR tag:deity',
  },
  {
    id: 'galaxy-collection',
    name: 'Cosmic Galaxy Series',
    slug: 'galaxy-collection',
    description: 'Mesmerizing deity crystal balls in premium K9 optical glass',
    fallbackImage: shivaPoojaRoom,
    query: 'product_type:galaxy OR tag:galaxy',
  },
  {
    id: 'accessories',
    name: 'Bases & Accessories',
    slug: 'accessories',
    description: 'Premium wooden LED bases and USB cables',
    fallbackImage: shivaPoojaRoom,
    query: 'product_type:accessories OR tag:accessory',
  },
];

function matchProductToCollection(product: ShopifyProduct['node'], collectionId: string): boolean {
  const title = product.title.toLowerCase();
  const handle = product.handle.toLowerCase();

  switch (collectionId) {
    case 'led-frames':
      return title.includes('led frame') || title.includes('photo frame') || handle.includes('led-frame') || handle.includes('photo-frame');
    case 'crystal-lamps':
    case 'deity-lamps':
      return title.includes('crystal') || title.includes('lamp') || title.includes('ganesha') || title.includes('krishna') || title.includes('shiva') || title.includes('hanuman') || title.includes('lakshmi') || title.includes('durga') || title.includes('saraswati') || handle.includes('crystal') || handle.includes('lamp');
    case 'galaxy-collection':
      return title.includes('galaxy') || title.includes('cosmos') || title.includes('solar') || title.includes('moon') || title.includes('nebula') || handle.includes('galaxy');
    case 'gift-sets':
      return title.includes('gift') || title.includes('set') || handle.includes('gift');
    case 'accessories':
      return title.includes('base') || title.includes('accessory') || title.includes('cable') || title.includes('stand') || handle.includes('base') || handle.includes('accessory');
    default:
      return false;
  }
}

export function useShopifyCollections() {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true);
      setError(null);
      try {
        const data = await fetchProducts(50);
        setProducts(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load collections');
        console.error('Failed to fetch products for collections:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadProducts();
  }, []);

  const collections = useMemo<Collection[]>(() => {
    // Show only the main 3 categories + deity-lamps
    const mainCollections = COLLECTION_DEFINITIONS.filter(d => 
      ['led-frames', 'crystal-lamps', 'gift-sets'].includes(d.id)
    );

    return mainCollections.map(def => {
      const matchingProducts = products.filter(p => matchProductToCollection(p.node, def.id));
      const firstImage = matchingProducts[0]?.node.images?.edges?.[0]?.node.url || def.fallbackImage;

      return {
        id: def.id,
        name: def.name,
        slug: def.slug,
        description: def.description,
        image: firstImage,
        productCount: matchingProducts.length || (def.id === 'led-frames' ? 5 : def.id === 'gift-sets' ? 3 : products.length),
      };
    });
  }, [products]);

  return { collections, products, isLoading, error };
}

// Hook to get products for a specific collection
export function useCollectionProducts(collectionSlug: string) {
  const [products, setProducts] = useState<ShopifyProduct[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function loadProducts() {
      setIsLoading(true);
      setError(null);
      try {
        const allProducts = await fetchProducts(50);
        if (collectionSlug === 'all') {
          setProducts(allProducts);
        } else {
          const filtered = allProducts.filter(p => matchProductToCollection(p.node, collectionSlug));
          setProducts(filtered.length > 0 ? filtered : allProducts);
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load products');
        console.error('Failed to fetch collection products:', err);
      } finally {
        setIsLoading(false);
      }
    }
    loadProducts();
  }, [collectionSlug]);

  return { products, isLoading, error };
}
