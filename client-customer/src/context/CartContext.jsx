import React, { createContext, useContext, useState, useEffect } from 'react';
import { useConfig } from './ConfigContext';

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const { config } = useConfig();
  const [cartItems, setCartItems] = useState(() => {
    const saved = localStorage.getItem('blinkit_cart');
    return saved ? JSON.parse(saved) : {};
  });
  const [activeShop, setActiveShop] = useState(() => {
    const saved = localStorage.getItem('blinkit_active_shop');
    return saved ? JSON.parse(saved) : null;
  });
  const [isOpenCart, setIsOpenCart] = useState(false);

  useEffect(() => {
    localStorage.setItem('blinkit_cart', JSON.stringify(cartItems));
    localStorage.setItem('blinkit_active_shop', JSON.stringify(activeShop));
  }, [cartItems, activeShop]);

  const addToCart = (shopProduct, shop) => {
    // Check if adding from a different shop
    if (activeShop && activeShop._id !== shop._id && Object.keys(cartItems).length > 0) {
      const confirmSwitch = window.confirm(
        `Your cart already has items from "${activeShop.name}". Clear cart and start fresh from "${shop.name}"?`
      );
      if (!confirmSwitch) return;
      clearCart();
    }

    setActiveShop(shop);
    const prodId = shopProduct.product._id;
    const activePrice = shopProduct.discountPrice || shopProduct.price;

    setCartItems((prev) => {
      const existing = prev[prodId];
      const newQty = existing ? existing.quantity + 1 : 1;
      return {
        ...prev,
        [prodId]: {
          productId: prodId,
          name: shopProduct.product.name,
          unit: shopProduct.product.unit,
          image: shopProduct.product.image,
          price: activePrice,
          mrp: shopProduct.price,
          quantity: newQty,
          maxStock: shopProduct.stock,
          shopId: shop._id,
        },
      };
    });
  };

  const updateQuantity = (productId, delta) => {
    setCartItems((prev) => {
      const item = prev[productId];
      if (!item) return prev;
      const newQty = item.quantity + delta;

      if (newQty <= 0) {
        const copy = { ...prev };
        delete copy[productId];
        if (Object.keys(copy).length === 0) {
          setActiveShop(null);
        }
        return copy;
      }

      return {
        ...prev,
        [productId]: {
          ...item,
          quantity: Math.min(newQty, item.maxStock || 99),
        },
      };
    });
  };

  const clearCart = () => {
    setCartItems({});
    setActiveShop(null);
  };

  const mergeOrderIntoCart = (orderCartItems, shop) => {
    if (!shop?._id || !Array.isArray(orderCartItems) || orderCartItems.length === 0) return;
    const isSameShop = !activeShop?._id || activeShop._id === shop._id;

    setCartItems((prev) => {
      const nextCart = isSameShop ? { ...prev } : {};
      for (const item of orderCartItems) {
        if (!item?.productId || Number(item.quantity) <= 0) continue;
        const maxStock = Number(item.maxStock || 99);
        const prevQty = isSameShop && nextCart[item.productId] ? Number(nextCart[item.productId].quantity || 0) : 0;
        nextCart[item.productId] = {
          productId: item.productId,
          name: item.name,
          unit: item.unit,
          image: item.image,
          price: item.price,
          mrp: item.mrp || item.price,
          quantity: Math.min(prevQty + Number(item.quantity), maxStock),
          maxStock,
          shopId: shop._id,
        };
      }
      return nextCart;
    });
    setActiveShop(shop);
    setIsOpenCart(true);
  };

  const itemsList = Object.values(cartItems);
  const itemCount = itemsList.reduce((acc, item) => acc + item.quantity, 0);
  const subtotal = itemsList.reduce((acc, item) => acc + item.price * item.quantity, 0);
  const freeThreshold = Number(config?.freeDeliveryThreshold ?? 199);
  const configuredFee = Number(config?.deliveryFee ?? 15);
  const deliveryFee = subtotal === 0 ? 0 : subtotal > freeThreshold ? 0 : configuredFee;
  const totalAmount = subtotal + deliveryFee;

  return (
    <CartContext.Provider
      value={{
        cartItems,
        itemsList,
        activeShop,
        isOpenCart,
        setIsOpenCart,
        addToCart,
        updateQuantity,
        clearCart,
        mergeOrderIntoCart,
        replaceCartWithOrder: mergeOrderIntoCart,
        itemCount,
        subtotal,
        deliveryFee,
        totalAmount,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
