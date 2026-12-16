const { products: catalog, sizes: sizeNames } = require('./catalog-data');

function buildLineItems(items) {
  if (!Array.isArray(items) || items.length < 1 || items.length > 20) throw new Error('Choose at least one product.');
  let subtotal = 0;
  let hasQuoteItems = false;
  const lines = items.map((item) => {
    const product = catalog[item?.productId];
    const isBulk = item?.size === 'bulk';
    const quantity = Number(item?.quantity);
    const unitPrice = isBulk ? product?.bulkPricePerLitre : product?.prices[item?.size];
    const validQuantity = Number.isSafeInteger(quantity)
      && (isBulk ? quantity >= 101 && quantity <= 10000 : quantity >= 1 && quantity <= 200);
    if (!product || unitPrice === undefined || unitPrice === null || !validQuantity) {
      throw new Error('One or more selected products or quantities are invalid.');
    }
    const lineTotal = unitPrice * quantity;
    if (!Number.isSafeInteger(lineTotal) || lineTotal > 1000000000 || subtotal + lineTotal > 1000000000) {
      throw new Error('The order total is over the online checkout limit. Contact MIDDEY for assistance.');
    }
    subtotal += lineTotal;
    return {
      productId: item.productId,
      title: product.title,
      size: item.size,
      sizeLabel: isBulk ? `${quantity} litres` : sizeNames[item.size],
      quantity,
      unitPrice,
      lineTotal,
      requiresQuote: false,
    };
  });
  return { lines, subtotal, hasQuoteItems };
}

module.exports = { catalog, sizeNames, buildLineItems };
