import { useEffect } from "react";
import { Toaster } from "react-hot-toast";

import AppRoutes from "./routes/AppRoutes";
import { authApi, cartApi, wishlistApi } from "./services/api";
import {
  getCurrentUser,
  logoutUser,
  mapServerCartToLocal,
  saveUserCart,
  saveUserWishlist,
  setCurrentUser,
} from "./utils/storage";

const App = () => {
  useEffect(() => {
    const syncSession = async () => {
      if (!getCurrentUser()) return;
      try {
        const user = await authApi.getCurrentUser();
        if (user) {
          setCurrentUser(user);
          const [cartData, wishlistProducts] = await Promise.all([
            cartApi.get(),
            wishlistApi.get(),
          ]);
          saveUserCart(mapServerCartToLocal(cartData));
          saveUserWishlist(wishlistProducts);
        }
      } catch (error) {
        if (error?.status === 401) {
          logoutUser();
        }
      }
    };
    syncSession();
  }, []);

  return (
    <>
      <AppRoutes />

      <Toaster
        position="top-right"
        toastOptions={{
          duration: 3000,
        }}
      />
    </>
  );
};

export default App;
