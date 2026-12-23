import api from "./axios";

export const fetchOrders = async () => {
  const response = await api.get("/orders/fetch-orders");

  return response.data.data;
};

export const fetchPartialOrders = async () => {
  const response = await api.get("/orders/fetch-partial-orders");

  return response.data.data;
};

export const fetchOrderById = async (order_id) => {
  const response = await api.get(`/orders/${order_id}`);
  return response.data.data;
};

export const addOrder = async (payload) => {
  const response = await api.post("/orders/add-order", payload);

  return response.data;
};

export const updateOrder = async (payload) => {
  const response = await api.put("/orders/update-order", payload);

  return response.data;
};

export const deleteOrder = async (order_id) => {
  const response = await api.delete("/orders/delete-order", {
    data: { order_id },
  });

  return response.data;
};

export const increaseReminder = async (order_id) => {
  const response = await api.patch("/orders/increase-reminder", {
    order_id,
  });

  return response.data;
};

export const markOrderPaid = async (order_id) => {
  const response = await api.patch("/orders/mark-paid", {
    order_id,
  });

  return response.data;
};

export const recordPartialPayment = async (order_id, amount) => {
  const response = await api.patch("/orders/partial-payment", {
    order_id,
    amount,
  });

  return response.data;
};

export const fetchCustomerPartialBalance = async ({
  customer_id,
  customer_name,
}) => {
  const params = {};
  if (customer_id) params.customer_id = customer_id;
  if (customer_name) params.customer_name = customer_name;

  const response = await api.get("/orders/customer-partial-balance", {
    params,
  });

  return response.data.data;
};

export const clearCustomerPartialBalance = async ({
  customer_id,
  customer_name,
}) => {
  const response = await api.post("/orders/clear-partial-balance", {
    customer_id,
    customer_name,
  });

  return response.data;
};
