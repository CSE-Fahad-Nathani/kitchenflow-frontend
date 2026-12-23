/** Sample order used to preview every bill design on /billDesigns */
export const sampleOrder = {
  order_number: "1042",
  customer_name: "Ayesha Khan",
  customer_mobile: "9876543210",
  delivery_datetime: "2026-12-24T13:30:00",
  delivery_charge: 50,
  discount: 20,
  total_amount: 1060,
  items: [
    {
      order_item_id: 1,
      dish_name: "Chicken Biryani",
      variant_name: "Full",
      quantity: 2,
      unit_price: 320,
      total_price: 640,
    },
    {
      order_item_id: 2,
      dish_name: "Paneer Tikka",
      variant_name: "Half",
      quantity: 1,
      unit_price: 180,
      total_price: 180,
    },
    {
      order_item_id: 3,
      dish_name: "Dal Tadka",
      variant_name: "",
      quantity: 3,
      unit_price: 70,
      total_price: 210,
    },
  ],
};
