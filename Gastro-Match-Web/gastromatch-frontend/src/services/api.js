const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000/api";

async function request(path, options = {}) {
  const token = localStorage.getItem("gastromatch_token");

  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {})
    }
  });

  if (response.ok && response.headers.get("Content-Type")?.startsWith("application/pdf")) {
    return response.blob();
  }

  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const err = new Error(data.message || "Não foi possível concluir a solicitação.");
    err.status = response.status;
    err.code = data.code || null;
    throw err;
  }

  return data;
}

export const api = {
  login: (email, password) =>
    request("/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password })
    }),

  register: (name, email, password, role = "USER", extraData = {}) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ name, email, password, role, ...extraData })
    }),

  me: () => request("/auth/me"),

  updateProfile: (data) =>
    request("/auth/profile", {
      method: "PUT",
      body: JSON.stringify(data)
    }),

  deleteAccount: () =>
    request("/auth/account", {
      method: "DELETE"
    }),

  recipes: (search = "") =>
    request(`/recipes${search ? `?search=${encodeURIComponent(search)}` : ""}`),

  recipe: (id) => request(`/recipes/${id}`),

  downloadRecipePdf: async (id, filename) => {
    const file = await request(`/recipes/${id}/pdf`);
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  },

  categories: () => request("/categories"),

  chefs: () => request("/chefs"),

  allReviews: () => request("/reviews"),

  favorites: () => request("/favorites"),

  toggleFavorite: (recipeId) =>
    request(`/favorites/${recipeId}`, { method: "POST" }),

  reviews: (recipeId) => request(`/reviews/recipe/${recipeId}`),

  createReview: (recipeId, rating, comment) =>
    request(`/reviews/recipe/${recipeId}`, {
      method: "POST",
      body: JSON.stringify({ rating, comment })
    }),

  orders: () => request("/orders"),

  checkoutMode: () => request("/orders/checkout-mode"),

  createOrder: (items) =>
    request("/orders", {
      method: "POST",
      body: JSON.stringify({ items })
    }),

  checkout: (items, paymentMethod = "PIX") =>
    request("/orders", {
      method: "POST",
      body: JSON.stringify({ items, paymentMethod })
    }),

  confirmPayment: (orderId, { verifyOnly = false } = {}) =>
    request(`/orders/${orderId}/confirm-payment`, {
      method: "POST",
      body: JSON.stringify({ verifyOnly })
    }),

  myRecipes: () => request("/recipes/mine"),

  createRecipe: (data) =>
    request("/recipes", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  updateRecipe: (id, data) =>
    request(`/recipes/${id}`, {
      method: "PUT",
      body: JSON.stringify(data)
    }),

  deleteRecipe: (id) =>
    request(`/recipes/${id}`, {
      method: "DELETE"
    }),

  submitChefApplication: (data) =>
    request("/chefs/apply", {
      method: "POST",
      body: JSON.stringify(data)
    }),

  adminChefApplications: () => request("/chefs/admin/applications"),

  adminUpdateChefStatus: (chefId, status, adminComment = "") =>
    request(`/chefs/admin/${chefId}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status, adminComment })
    })
};
