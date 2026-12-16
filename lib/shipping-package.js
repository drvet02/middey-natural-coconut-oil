const { shippingProfiles } = require('./catalog-data');

function bulkPackages(litres) {
  let remaining = litres;
  const packages = [];
  for (const size of ['100L', '50L', '25L', '10L', '5L', '1L']) {
    const profile = shippingProfiles[size];
    const count = Math.floor(remaining / profile.litres);
    if (count > 0) {
      packages.push({ size, profile, count });
      remaining -= count * profile.litres;
    }
  }
  if (remaining > 0) throw new Error('Could not calculate package dimensions for this order.');
  return packages;
}

function combinedDimensions(packages) {
  const count = packages.reduce((sum, item) => sum + item.count, 0);
  const length = Math.max(...packages.map((item) => item.profile.lengthCm));
  const width = Math.max(...packages.map((item) => item.profile.widthCm));
  const height = Math.max(...packages.map((item) => item.profile.heightCm));
  if (count === 1) return { length, width, height };

  let best = null;
  for (let rows = 1; rows <= count; rows += 1) {
    const columns = Math.ceil(count / rows);
    const candidate = { length: length * rows, width: width * columns, height };
    const longestSide = Math.max(candidate.length, candidate.width, candidate.height);
    const volume = candidate.length * candidate.width * candidate.height;
    if (!best || longestSide < best.longestSide || (longestSide === best.longestSide && volume < best.volume)) {
      best = { ...candidate, longestSide, volume };
    }
  }
  return { length: best.length, width: best.width, height: best.height };
}

function buildShippingPackage(lines) {
  const packageMap = new Map();
  for (const line of lines) {
    const packages = line.size === 'bulk'
      ? bulkPackages(line.quantity)
      : [{ size: line.size, profile: shippingProfiles[line.size], count: line.quantity }];
    for (const entry of packages) {
      const key = `${line.productId}:${entry.size}`;
      const current = packageMap.get(key) || {
        name: `${line.title} (${entry.size === '500ml' ? '500 ml' : entry.size.replace('L', ' L')})`,
        profile: entry.profile,
        count: 0,
        unitValue: 0,
      };
      const packageValue = line.size === 'bulk' ? line.unitPrice * entry.profile.litres : line.unitPrice;
      current.count += entry.count;
      current.unitValue += entry.count * packageValue;
      packageMap.set(key, current);
    }
  }

  const packages = [...packageMap.values()];
  const weightKg = packages.reduce((sum, item) => sum + item.profile.weightKg * item.count, 0);
  const packageItems = packages.map((item) => ({
    name: item.name,
    description: 'Sealed coconut oil in a plastic container',
    unit_weight: item.profile.weightKg.toFixed(2),
    unit_amount: String(Math.ceil(item.unitValue / item.count)),
    quantity: String(item.count),
  }));

  return {
    weightKg: Number(weightKg.toFixed(2)),
    packageItems,
    packageDimension: combinedDimensions(packages.map((item) => ({ profile: item.profile, count: item.count }))),
  };
}

module.exports = { buildShippingPackage };
