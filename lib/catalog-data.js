const catalog = {
  sizes: {
    '500ml': '500 ml',
    '1L': '1 litre',
    '5L': '5 litres',
    '10L': '10 litres',
    '25L': '25 litres',
    '50L': '50 litres',
    '100L': '100 litres',
    bulk: 'More than 100 litres',
  },
  // Provisional filled-package weights and outer dimensions; verify against MIDDEY's actual keg supplier before taking live courier rates.
  shippingProfiles: {
    '500ml': { litres: 0.5, weightKg: 0.65, lengthCm: 14, widthCm: 12, heightCm: 8 },
    '1L': { litres: 1, weightKg: 1.2, lengthCm: 18, widthCm: 13, heightCm: 8 },
    '5L': { litres: 5, weightKg: 5.3, lengthCm: 30, widthCm: 18, heightCm: 13 },
    '10L': { litres: 10, weightKg: 10.6, lengthCm: 33, widthCm: 22, heightCm: 22 },
    '25L': { litres: 25, weightKg: 24, lengthCm: 45, widthCm: 27, heightCm: 27 },
    '50L': { litres: 50, weightKg: 48, lengthCm: 59, widthCm: 39, heightCm: 39 },
    '100L': { litres: 100, weightKg: 95, lengthCm: 76, widthCm: 40, heightCm: 40 },
  },
  products: {
    cold: {
      title: 'Cold-Pressed Coconut Oil',
      description: 'Naturally extracted from fresh coconuts through a cold-pressing process. A natural coconut oil option for customers who appreciate minimally processed coconut products.',
      prices: { '500ml': 8500, '1L': 15000, '5L': 65000, '10L': 120000, '25L': 270000, '50L': 540000, '100L': 1080000, bulk: null },
      bulkPricePerLitre: 10800,
    },
    hot: {
      title: 'Hot-Pressed Coconut Oil',
      description: 'Produced using a heat-assisted extraction process to obtain natural coconut oil from coconut materials. A versatile option for customers looking for quality coconut oil for everyday needs.',
      prices: { '500ml': 6500, '1L': 10000, '5L': 50000, '10L': 110000, '25L': 230000, '50L': 460000, '100L': 920000, bulk: null },
      bulkPricePerLitre: 9200,
    },
  },
};

module.exports = catalog;
