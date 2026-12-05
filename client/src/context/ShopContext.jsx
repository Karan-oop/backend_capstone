import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import toast from 'react-hot-toast';
import api, { errMsg } from '../services/api';
import { useAuth } from './AuthContext';

const ShopContext = createContext(null);
const EMPTY_CART = { items: [], count: 0, subtotal: 0, shipping: 0, tax: 0, total: 0 };

/** Cart and wishlist state for the logged-in customer. Both are stored in MongoDB, not the browser. */
export function ShopProvider({ children }) {
  const { user } = useAuth();
  const [cart, setCart] = useState(EMPTY_CART);
  const [wishlist, setWishlist] = useState([]);
  const [cartLoading, setCartLoading] = useState(false);

  const refreshCart = useCallback(async () => {
    if (!user) return setCart(EMPTY_CART);
    setCartLoading(true);
    try {
      const { data } = await api.get('/cart');
      setCart(data.cart);
    } finally {
      setCartLoading(false);
    }
  }, [user]);

  const refreshWishlist = useCallback(async () => {
    if (!user) return setWishlist([]);
    const { data } = await api.get('/wishlist');
    setWishlist(data.products);
  }, [user]);

  useEffect(() => {
    if (user && user.role === 'customer') {
      refreshCart().catch(() => {});
      refreshWishlist().catch(() => {});
    } else {
      setCart(EMPTY_CART);
      setWishlist([]);
    }
  }, [user, refreshCart, refreshWishlist]);

  const addToCart = useCallback(async ({ productId, quantity = 1, size = '', color = '' }) => {
    try {
      const { data } = await api.post('/cart/items', { productId, quantity, size, color });
      setCart(data.cart);
      toast.success('Added to cart');
      return true;
    } catch (e) {
      toast.error(errMsg(e));
      return false;
    }
  }, []);

  const updateQty = useCallback(async (itemId, quantity) => {
    try {
      const { data } = await api.patch(`/cart/items/${itemId}`, { quantity });
      setCart(data.cart);
    } catch (e) {
      toast.error(errMsg(e));
    }
  }, []);

  const removeItem = useCallback(async (itemId) => {
    try {
      const { data } = await api.delete(`/cart/items/${itemId}`);
      setCart(data.cart);
      toast.success('Removed from cart');
    } catch (e) {
      toast.error(errMsg(e));
    }
  }, []);

  const wishIds = useMemo(() => new Set(wishlist.map((p) => p._id)), [wishlist]);

  const toggleWishlist = useCallback(async (productId) => {
    const inList = wishIds.has(productId);
    try {
      const { data } = inList ? await api.delete(`/wishlist/${productId}`) : await api.post(`/wishlist/${productId}`);
      setWishlist(data.products);
      toast.success(inList ? 'Removed from wishlist' : 'Saved to wishlist');
    } catch (e) {
      toast.error(errMsg(e));
    }
  }, [wishIds]);

  const value = useMemo(
    () => ({ cart, setCart, cartLoading, refreshCart, addToCart, updateQty, removeItem, wishlist, wishIds, toggleWishlist, refreshWishlist }),
    [cart, cartLoading, refreshCart, addToCart, updateQty, removeItem, wishlist, wishIds, toggleWishlist, refreshWishlist]
  );

  return <ShopContext.Provider value={value}>{children}</ShopContext.Provider>;
}

// eslint-disable-next-line react-refresh/only-export-components
export const useShop = () => useContext(ShopContext);
