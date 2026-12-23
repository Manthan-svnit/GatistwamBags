import { freeShippingThresholdPaise } from "@/config/shop";
import { formatINR } from "@/lib/money";

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqGroup {
  id: string;
  title: string;
  items: FaqItem[];
}

const freeShippingLabel = formatINR(freeShippingThresholdPaise);

// TODO(client): review and confirm every answer before launch.
export const faqGroups: FaqGroup[] = [
  {
    id: "orders-payments",
    title: "Orders and payments",
    items: [
      {
        id: "how-to-order",
        question: "How do I place an order?",
        answer:
          "Browse our collections, pick your preferred colour or size, add items to your cart, and follow the checkout steps to confirm your delivery address and payment.",
      },
      {
        id: "payment-methods",
        question: "Which payment methods do you accept?",
        answer:
          "We accept UPI, debit and credit cards, netbanking, and popular wallets through a secure payment provider. TODO(client): confirm whether cash on delivery is offered.",
      },
      {
        id: "card-storage",
        question: "Do you store my card details?",
        answer:
          "No. Payments are handled directly by our payment provider, and we do not store your card number, CVV, or UPI PIN on our servers.",
      },
      {
        id: "cancel-order",
        question: "How can I cancel an order?",
        answer:
          "You can request a cancellation before your parcel is dispatched by contacting us with your order number. TODO(client): confirm cancellation cutoff time.",
      },
    ],
  },
  {
    id: "shipping-delivery",
    title: "Shipping and delivery",
    items: [
      {
        id: "delivery-time",
        question: "How long does delivery take?",
        answer:
          "Orders usually arrive within a few working days depending on your location and pincode. TODO(client): confirm exact dispatch and delivery timelines.",
      },
      {
        id: "shipping-charges",
        question: "How much does shipping cost?",
        answer: `Orders of ${freeShippingLabel} or more qualify for free shipping. For smaller orders, shipping charges are calculated at checkout. TODO(client): confirm flat shipping fee and free-shipping threshold.`,
      },
      {
        id: "order-tracking",
        question: "How do I track my order?",
        answer:
          "Once your order is dispatched, we share the courier tracking details using the contact information on your order. TODO(client): confirm email/WhatsApp tracking updates.",
      },
      {
        id: "delivery-areas",
        question: "Where do you deliver?",
        answer:
          "We deliver across serviceable Indian pincodes. Use the pincode checker on any product page for an estimate. TODO(client): confirm whether international shipping is available.",
      },
    ],
  },
  {
    id: "returns-refunds",
    title: "Returns and refunds",
    items: [
      {
        id: "can-i-return",
        question: "Can I return a bag?",
        answer:
          "Unused items in original condition may be eligible for return within our return window. TODO(client): confirm return window days and non-returnable items.",
      },
      {
        id: "how-refunds-work",
        question: "How do refunds work?",
        answer:
          "After the returned item is received and checked, approved refunds are issued to your original payment method. TODO(client): confirm refund processing working days.",
      },
      {
        id: "damaged-item",
        question: "What if my item arrives damaged?",
        answer:
          "Please reach out within TODO(client) hours of delivery with your order number and clear photos of the parcel and item so we can arrange a replacement or refund.",
      },
    ],
  },
  {
    id: "about-bags",
    title: "About our bags",
    items: [
      {
        id: "are-they-handmade",
        question: "Are Gatistwam bags handmade?",
        answer:
          "Yes. Each bag is stitched by hand in small batches, so slight variations in stitching, measurements, or pattern placement are normal.",
      },
      {
        id: "wash-and-care",
        question: "How should I wash and care for my bag?",
        answer:
          "For cotton and canvas bags, spot clean gently with mild soap and cold water and air dry in shade; wipe jute bags with a damp cloth instead of soaking. TODO(client): confirm care notes per fabric.",
      },
      {
        id: "custom-bulk-orders",
        question: "Do you take custom or bulk orders?",
        answer:
          "TODO(client): confirm minimum order quantities, lead times, and how customers should enquire about wedding favours, hampers, or bulk orders.",
      },
    ],
  },
];
