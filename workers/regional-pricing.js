export function regionalPlan(request) {
  const mainland = request.cf?.country === "CN";
  return { id: "pro", amount: mainland ? 4200 : 799, currency: mainland ? "cny" : "usd", billing: "one_time", maxActivations: 3 };
}

export function checkoutQuote(request, env, data, ApiError) {
  const { amount, currency } = regionalPlan(request);
  if (data.expectedAmount !== amount || data.expectedCurrency !== currency) throw new ApiError(409, "price_changed");
  const priceId = currency === "cny" ? env.STRIPE_PRICE_PRO_CNY : env.STRIPE_PRICE_PRO_USD;
  return { amount, currency, priceId };
}
