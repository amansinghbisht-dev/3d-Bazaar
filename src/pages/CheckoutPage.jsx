import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  CreditCard,
  Lock,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { formatPrice } from '../lib/catalogQuery.js';
import { useStore } from '../context/StoreContext.jsx';
import { saveStoredOrder } from '../services/adminStorage.js';

const INDIAN_STATES = [
  'Andhra Pradesh',
  'Bihar',
  'Delhi',
  'Gujarat',
  'Haryana',
  'Karnataka',
  'Kerala',
  'Madhya Pradesh',
  'Maharashtra',
  'Odisha',
  'Punjab',
  'Rajasthan',
  'Tamil Nadu',
  'Telangana',
  'Uttar Pradesh',
  'West Bengal',
  'Other State / UT',
];

const DELIVERY_TIERS = [
  {
    id: 'standard',
    label: 'Standard Pan-India Delivery (2–4 business days)',
    fallbackCost: 49,
  },
  {
    id: 'priority',
    label: 'One-Day Express Air (Next business day)',
    fallbackCost: 99,
  },
];

const PAYMENT_METHODS = [
  { id: 'upi', label: 'UPI (GPay / PhonePe / Paytm — Demo)' },
  { id: 'card', label: 'Credit / Debit Card / RuPay (Demo)' },
  { id: 'netbanking', label: 'NetBanking (Major Indian Banks — Demo)' },
  { id: 'cod', label: 'Cash on Delivery (Pay at Doorstep — Demo)' },
];

function sanitizeIndianMobile(raw) {
  const digits = String(raw || '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export default function CheckoutPage() {
  const { cart, cartSummary, checkoutDraft, setCheckoutDraft, clearCart, products } = useStore();
  const navigate = useNavigate();

  const [step, setStep] = useState(1);
  const [errors, setErrors] = useState({});
  const [confirmedOrder, setConfirmedOrder] = useState(null);

  const selectedTier =
    DELIVERY_TIERS.find((t) => t.id === checkoutDraft.deliveryTier) || DELIVERY_TIERS[0];
  const shippingCost =
    selectedTier.id === 'standard' && cartSummary.freeShippingUnlocked
      ? 0
      : selectedTier.fallbackCost;
  const orderTotal = Math.round(cartSummary.subtotal + shippingCost);

  const updateField = (field, value) => {
    setCheckoutDraft((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: '' }));
    }
  };

  const validateStep1 = () => {
    const nextErrors = {};
    if (!checkoutDraft.fullName.trim()) nextErrors.fullName = 'Enter recipient full name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(checkoutDraft.email.trim())) {
      nextErrors.email = 'Enter a valid email address.';
    }
    const mobileDigits = sanitizeIndianMobile(checkoutDraft.phone);
    if (!/^[6-9]\d{9}$/.test(mobileDigits)) {
      nextErrors.phone = 'Enter a valid 10-digit Indian mobile number.';
    }
    if (checkoutDraft.address.trim().length < 5) {
      nextErrors.address = 'Enter house/flat, street, and locality.';
    }
    if (!checkoutDraft.city.trim()) nextErrors.city = 'Enter your city or town.';
    if (!checkoutDraft.state.trim()) nextErrors.state = 'Select your state.';
    if (!/^\d{6}$/.test(checkoutDraft.pinCode.trim())) {
      nextErrors.pinCode = 'Enter a valid 6-digit Indian PIN code.';
    }
    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handlePlaceOrder = () => {
    const refId = `KL-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
    const paymentLabel =
      PAYMENT_METHODS.find((m) => m.id === checkoutDraft.paymentMethod)?.label ||
      PAYMENT_METHODS[0].label;

    const orderItems = cart.map((item) => {
      const catalogItem = products.find((p) => p.id === item.id);
      return {
        id: item.id,
        title: item.title,
        sku: catalogItem?.sku || `KL-${String(item.id).padStart(4, '0')}`,
        hsnCode: catalogItem?.hsnCode || '8471',
        gstRate: catalogItem?.gstRate ?? 18,
        quantity: item.quantity,
        unitPrice: item.price,
        lineTotal: item.price * item.quantity,
      };
    });

    saveStoredOrder({
      orderId: refId,
      orderDate: new Date().toISOString(),
      customerName: checkoutDraft.fullName.trim() || 'Customer',
      customerState: checkoutDraft.state || 'Uttarakhand',
      customerGstin: '',
      paymentMethod: checkoutDraft.paymentMethod.toUpperCase(),
      status: checkoutDraft.paymentMethod === 'cod' ? 'Pending' : 'Paid',
      isDemo: false,
      shippingCost,
      items: orderItems,
      totalAmount: orderTotal,
    });

    setConfirmedOrder({
      orderId: refId,
      placedAt: new Date().toLocaleDateString('en-IN', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
      }),
      items: cart,
      subtotal: cartSummary.subtotal,
      savings: cartSummary.totalSavings,
      shippingCost,
      total: orderTotal,
      shippingAddress: {
        ...checkoutDraft,
        mobileNormalized: sanitizeIndianMobile(checkoutDraft.phone),
      },
      deliveryLabel: selectedTier.label,
      paymentLabel,
    });
    clearCart();
  };

  if (confirmedOrder) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <section className="rounded-md border border-[var(--border)] bg-[var(--surface)] p-6 sm:p-8 space-y-6">
          <div className="flex items-start gap-4 border-b border-[var(--border)] pb-6">
            <span className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[var(--deal-bg)] text-[var(--deal-green)]">
              <CheckCircle2 className="h-7 w-7" />
            </span>
            <div>
              <p className="font-mono-tabular text-xs uppercase tracking-wider text-[var(--deal-green)] font-bold">
                Simulated Order Confirmed · {confirmedOrder.orderId}
              </p>
              <h1 className="text-2xl sm:text-3xl font-bold mt-1">Thank you for your order</h1>
              <p className="text-sm text-[var(--muted)] mt-1">
                Placed on {confirmedOrder.placedAt}. Confirmation sent to{' '}
                <strong>{confirmedOrder.shippingAddress.email}</strong> (demo receipt — no real payment was processed).
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm bg-[var(--surface-alt)] rounded-md border border-[var(--border)] p-4">
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Delivery Address
              </div>
              <div className="font-semibold">{confirmedOrder.shippingAddress.fullName}</div>
              <div className="text-[var(--muted)]">{confirmedOrder.shippingAddress.address}</div>
              {confirmedOrder.shippingAddress.landmark && (
                <div className="text-[var(--muted)]">Landmark: {confirmedOrder.shippingAddress.landmark}</div>
              )}
              <div className="text-[var(--muted)]">
                {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state} -{' '}
                {confirmedOrder.shippingAddress.pinCode}
              </div>
              <div className="text-[var(--muted)] mt-1">
                Mobile: +91 {confirmedOrder.shippingAddress.mobileNormalized}
              </div>
            </div>
            <div>
              <div className="text-xs font-bold uppercase tracking-wider text-[var(--muted)] mb-1">
                Delivery &amp; Payment
              </div>
              <div className="font-semibold">{confirmedOrder.deliveryLabel}</div>
              <div className="text-[var(--muted)] mt-1">{confirmedOrder.paymentLabel}</div>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[var(--muted)]">
              Items Ordered ({confirmedOrder.items.length})
            </h2>
            <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded-md">
              {confirmedOrder.items.map((item) => (
                <div key={item.variantKey} className="flex items-center justify-between gap-4 p-3 text-sm">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={item.image}
                      alt=""
                      className="h-12 w-12 rounded bg-[var(--surface-alt)] border border-[var(--border)] object-contain p-1 shrink-0"
                    />
                    <div className="min-w-0">
                      <div className="font-semibold truncate">{item.title}</div>
                      <div className="text-xs text-[var(--muted)]">
                        {item.variantLabel} · Qty {item.quantity}
                      </div>
                    </div>
                  </div>
                  <div className="font-bold tabular-nums shrink-0">
                    {formatPrice(item.price * item.quantity)}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-4 space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Subtotal (incl. GST)</span>
              <span className="tabular-nums">{formatPrice(confirmedOrder.subtotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Delivery</span>
              <span className="tabular-nums">
                {confirmedOrder.shippingCost === 0 ? 'FREE' : formatPrice(confirmedOrder.shippingCost)}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold pt-2 border-t border-[var(--border)]">
              <span>Order Total</span>
              <span className="tabular-nums">{formatPrice(confirmedOrder.total)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-6 min-h-[46px] text-sm font-bold"
            >
              Continue Shopping
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </section>
      </main>
    );
  }

  if (cart.length === 0) {
    return (
      <main className="mx-auto max-w-3xl px-4 py-12 sm:px-6 text-center space-y-4">
        <div className="mx-auto h-14 w-14 rounded-full bg-[var(--surface)] border border-[var(--border)] flex items-center justify-center text-[var(--muted)]">
          <ShoppingBag className="h-6 w-6" />
        </div>
        <h1 className="text-2xl font-bold">Your cart is empty</h1>
        <p className="text-sm text-[var(--muted)]">
          Add items from any department before proceeding to checkout.
        </p>
        <Link
          to="/catalog"
          className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-5 min-h-[44px] text-sm font-bold"
        >
          Browse Catalog
          <ArrowRight className="h-4 w-4" />
        </Link>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
        <div>
          <p className="text-xs font-mono-tabular uppercase tracking-wider text-[var(--muted)]">
            Demo Checkout (India) · Prices inclusive of GST
          </p>
          <h1 className="text-2xl sm:text-3xl font-bold mt-0.5">Checkout</h1>
        </div>
        <Link
          to="/catalog"
          className="btn-tactile inline-flex items-center gap-1.5 text-xs font-semibold text-[#9A3412] hover:underline min-h-[44px]"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Catalog
        </Link>
      </div>

      {/* Stepper */}
      <ol className="grid grid-cols-3 gap-2 sm:gap-4" aria-label="Checkout steps">
        {[
          { num: 1, title: 'Delivery Address' },
          { num: 2, title: 'Delivery & Payment' },
          { num: 3, title: 'Review & Place Order' },
        ].map((s) => {
          const active = step === s.num;
          const completed = step > s.num;
          return (
            <li
              key={s.num}
              className={`rounded-md border px-3 py-3 text-xs sm:text-sm font-semibold flex items-center gap-2 ${
                active
                  ? 'border-[#131921] bg-[#131921] text-white'
                  : completed
                    ? 'border-[var(--deal-green)] bg-[var(--deal-bg)] text-[var(--deal-green)]'
                    : 'border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]'
              }`}
            >
              <span className="font-mono-tabular">
                {completed ? <Check className="h-4 w-4" /> : `0${s.num}`}
              </span>
              <span className="truncate">{s.title}</span>
            </li>
          );
        })}
      </ol>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Main Step Content */}
        <section className="lg:col-span-8 rounded-md border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6">
          {step === 1 && (
            <div className="space-y-4">
              <h2 className="text-lg font-bold">1. Delivery Address (India)</h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="chk-name" className="block text-xs font-semibold mb-1.5">
                    Full Name (First &amp; Last name) *
                  </label>
                  <input
                    id="chk-name"
                    type="text"
                    value={checkoutDraft.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    aria-describedby={errors.fullName ? 'err-name' : undefined}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                    placeholder="Aarav Sharma"
                  />
                  {errors.fullName && (
                    <p id="err-name" className="text-xs text-red-700 mt-1">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-email" className="block text-xs font-semibold mb-1.5">
                    Email Address *
                  </label>
                  <input
                    id="chk-email"
                    type="email"
                    value={checkoutDraft.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    aria-describedby={errors.email ? 'err-email' : undefined}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                    placeholder="aarav@kartline.example"
                  />
                  {errors.email && (
                    <p id="err-email" className="text-xs text-red-700 mt-1">
                      {errors.email}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-phone" className="block text-xs font-semibold mb-1.5">
                    10-Digit Mobile Number *
                  </label>
                  <div className="flex rounded border border-[var(--border)] overflow-hidden focus-within:border-[#131921]">
                    <span className="inline-flex items-center px-3 bg-[var(--surface-alt)] border-r border-[var(--border)] text-xs font-mono-tabular font-semibold text-[var(--muted)]">
                      +91
                    </span>
                    <input
                      id="chk-phone"
                      type="tel"
                      inputMode="numeric"
                      value={checkoutDraft.phone}
                      onChange={(e) => updateField('phone', e.target.value)}
                      aria-invalid={Boolean(errors.phone)}
                      aria-describedby={errors.phone ? 'err-phone' : undefined}
                      className="flex-1 min-w-0 px-3 min-h-[44px] text-sm outline-none bg-white"
                      placeholder="9876543210"
                    />
                  </div>
                  {errors.phone && (
                    <p id="err-phone" className="text-xs text-red-700 mt-1">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-pin" className="block text-xs font-semibold mb-1.5">
                    6-Digit PIN Code *
                  </label>
                  <input
                    id="chk-pin"
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={checkoutDraft.pinCode}
                    onChange={(e) => updateField('pinCode', e.target.value.replace(/\D/g, ''))}
                    aria-invalid={Boolean(errors.pinCode)}
                    aria-describedby={errors.pinCode ? 'err-pin' : undefined}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm font-mono-tabular outline-none focus:border-[#131921]"
                    placeholder="560038"
                  />
                  {errors.pinCode && (
                    <p id="err-pin" className="text-xs text-red-700 mt-1">
                      {errors.pinCode}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="chk-address" className="block text-xs font-semibold mb-1.5">
                    Flat / House No., Building, Street &amp; Area *
                  </label>
                  <input
                    id="chk-address"
                    type="text"
                    value={checkoutDraft.address}
                    onChange={(e) => updateField('address', e.target.value)}
                    aria-invalid={Boolean(errors.address)}
                    aria-describedby={errors.address ? 'err-address' : undefined}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                    placeholder="12th Main, HAL 2nd Stage, Indiranagar"
                  />
                  {errors.address && (
                    <p id="err-address" className="text-xs text-red-700 mt-1">
                      {errors.address}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-city" className="block text-xs font-semibold mb-1.5">
                    Town / City *
                  </label>
                  <input
                    id="chk-city"
                    type="text"
                    value={checkoutDraft.city}
                    onChange={(e) => updateField('city', e.target.value)}
                    aria-invalid={Boolean(errors.city)}
                    aria-describedby={errors.city ? 'err-city' : undefined}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                    placeholder="Bengaluru"
                  />
                  {errors.city && (
                    <p id="err-city" className="text-xs text-red-700 mt-1">
                      {errors.city}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="chk-state" className="block text-xs font-semibold mb-1.5">
                    State / Union Territory *
                  </label>
                  <select
                    id="chk-state"
                    value={checkoutDraft.state}
                    onChange={(e) => updateField('state', e.target.value)}
                    aria-invalid={Boolean(errors.state)}
                    aria-describedby={errors.state ? 'err-state' : undefined}
                    className="w-full rounded border border-[var(--border)] bg-white px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                  >
                    {INDIAN_STATES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                  {errors.state && (
                    <p id="err-state" className="text-xs text-red-700 mt-1">
                      {errors.state}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="chk-landmark" className="block text-xs font-semibold mb-1.5">
                    Landmark (Optional)
                  </label>
                  <input
                    id="chk-landmark"
                    type="text"
                    value={checkoutDraft.landmark}
                    onChange={(e) => updateField('landmark', e.target.value)}
                    className="w-full rounded border border-[var(--border)] px-3 min-h-[44px] text-sm outline-none focus:border-[#131921]"
                    placeholder="Near Metro Station / Main Road"
                  />
                </div>
              </div>

              <div className="pt-3 flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    if (validateStep1()) setStep(2);
                  }}
                  className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-6 min-h-[46px] text-sm font-bold"
                >
                  Continue to Delivery
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 2 && (
            <div className="space-y-6">
              <div>
                <h2 className="text-lg font-bold mb-3 flex items-center gap-2">
                  <Truck className="h-5 w-5 text-[var(--deal-green)]" />
                  2. Delivery Speed
                </h2>
                <div className="space-y-2.5">
                  {DELIVERY_TIERS.map((tier) => {
                    const active = checkoutDraft.deliveryTier === tier.id;
                    const priceLabel =
                      tier.id === 'standard' && cartSummary.freeShippingUnlocked
                        ? 'FREE'
                        : formatPrice(tier.fallbackCost);
                    return (
                      <button
                        key={tier.id}
                        type="button"
                        onClick={() => updateField('deliveryTier', tier.id)}
                        className={`btn-tactile w-full flex items-center justify-between gap-4 rounded border px-4 py-3 text-left text-sm min-h-[52px] ${
                          active
                            ? 'border-[#131921] bg-[var(--bg)] font-semibold'
                            : 'border-[var(--border)] bg-white hover:bg-[var(--surface-alt)]'
                        }`}
                      >
                        <span>{tier.label}</span>
                        <span className="font-mono-tabular font-bold">{priceLabel}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <h3 className="text-base font-bold mb-3 flex items-center gap-2">
                  <CreditCard className="h-5 w-5 text-[#1D4ED8]" />
                  Payment Method (Simulated)
                </h3>
                <div className="space-y-2">
                  {PAYMENT_METHODS.map((pm) => {
                    const active = checkoutDraft.paymentMethod === pm.id;
                    return (
                      <button
                        key={pm.id}
                        type="button"
                        onClick={() => updateField('paymentMethod', pm.id)}
                        className={`btn-tactile w-full flex items-center justify-between rounded border px-4 py-3 text-left text-sm min-h-[48px] ${
                          active
                            ? 'border-[#131921] bg-[var(--bg)] font-semibold'
                            : 'border-[var(--border)] bg-white hover:bg-[var(--surface-alt)]'
                        }`}
                      >
                        <span>{pm.label}</span>
                        {active && <Check className="h-4 w-4 text-[var(--deal-green)]" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(1)}
                  className="btn-tactile inline-flex items-center gap-2 rounded border border-[var(--border)] px-5 min-h-[44px] text-sm font-semibold hover:bg-[var(--bg)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={() => setStep(3)}
                  className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--accent)] hover:bg-[var(--accent-hover)] text-[var(--accent-ink)] px-6 min-h-[46px] text-sm font-bold"
                >
                  Review Order
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>
            </div>
          )}

          {step === 3 && (
            <div className="space-y-5">
              <h2 className="text-lg font-bold">3. Review &amp; Place Simulated Order</h2>

              <div className="rounded border border-[var(--border)] bg-[var(--surface-alt)] p-4 grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                <div>
                  <div className="font-bold uppercase text-[var(--muted)] mb-1">Deliver To</div>
                  <div className="font-semibold text-sm">{checkoutDraft.fullName}</div>
                  <div>{checkoutDraft.address}</div>
                  {checkoutDraft.landmark && <div>Landmark: {checkoutDraft.landmark}</div>}
                  <div>
                    {checkoutDraft.city}, {checkoutDraft.state} - {checkoutDraft.pinCode}
                  </div>
                  <div className="text-[var(--muted)] mt-1">
                    +91 {sanitizeIndianMobile(checkoutDraft.phone)} · {checkoutDraft.email}
                  </div>
                </div>
                <div>
                  <div className="font-bold uppercase text-[var(--muted)] mb-1">Delivery &amp; Payment</div>
                  <div className="font-semibold text-sm">{selectedTier.label}</div>
                  <div className="mt-1">
                    {PAYMENT_METHODS.find((m) => m.id === checkoutDraft.paymentMethod)?.label}
                  </div>
                </div>
              </div>

              <div className="divide-y divide-[var(--border)] border border-[var(--border)] rounded">
                {cart.map((item) => (
                  <div key={item.variantKey} className="flex items-center justify-between gap-3 p-3 text-sm">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={item.image}
                        alt=""
                        className="h-12 w-12 rounded bg-[var(--surface-alt)] border border-[var(--border)] object-contain p-1 shrink-0"
                      />
                      <div className="min-w-0">
                        <div className="font-semibold truncate">{item.title}</div>
                        <div className="text-xs text-[var(--muted)]">
                          {item.variantLabel} · Qty {item.quantity}
                        </div>
                      </div>
                    </div>
                    <div className="font-bold tabular-nums shrink-0">
                      {formatPrice(item.price * item.quantity)}
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap justify-between gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setStep(2)}
                  className="btn-tactile inline-flex items-center gap-2 rounded border border-[var(--border)] px-5 min-h-[44px] text-sm font-semibold hover:bg-[var(--bg)]"
                >
                  <ArrowLeft className="h-4 w-4" />
                  Back
                </button>
                <button
                  type="button"
                  onClick={handlePlaceOrder}
                  className="btn-tactile inline-flex items-center gap-2 rounded bg-[var(--deal-green)] hover:opacity-95 text-white px-6 min-h-[48px] text-sm font-bold"
                >
                  <Lock className="h-4 w-4" />
                  Place Demo Order ({formatPrice(orderTotal)})
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Right Order Summary */}
        <aside className="lg:col-span-4 rounded-md border border-[var(--border)] bg-[var(--surface)] p-5 space-y-4 sticky top-32">
          <h2 className="text-base font-bold border-b border-[var(--border)] pb-3">
            Order Summary ({cartSummary.itemCount} items)
          </h2>

          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Items Subtotal (incl. GST)</span>
              <span className="font-semibold tabular-nums">{formatPrice(cartSummary.subtotal)}</span>
            </div>
            {cartSummary.totalSavings > 0 && (
              <div className="flex justify-between text-xs font-semibold text-[var(--deal-green)]">
                <span>MRP Discount Savings</span>
                <span className="tabular-nums">-{formatPrice(cartSummary.totalSavings)}</span>
              </div>
            )}
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Delivery</span>
              <span className="font-semibold tabular-nums">
                {shippingCost === 0 ? 'FREE' : formatPrice(shippingCost)}
              </span>
            </div>
          </div>

          <div className="border-t border-[var(--border)] pt-3 flex justify-between items-baseline">
            <span className="text-base font-bold">Total Payable</span>
            <span className="text-xl font-bold tabular-nums">{formatPrice(orderTotal)}</span>
          </div>
        </aside>
      </div>
    </main>
  );
}
