export const CUST_TYPE_STORAGE_KEY = 'order_demo_cust_type_mode';
export const MERCH_TYPE_STORAGE_KEY = 'order_demo_merch_type_mode';

export function loadTypeMode(key, allowed, fallback) {
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const val = localStorage.getItem(key);
    return allowed.includes(val) ? val : fallback;
  } catch {
    return fallback;
  }
}

export function saveTypeMode(key, val) {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(key, val);
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}

export function loadCustTypeMode() {
  return loadTypeMode(CUST_TYPE_STORAGE_KEY, ['standard', 'large'], 'standard');
}

export function saveCustTypeMode(mode) {
  saveTypeMode(CUST_TYPE_STORAGE_KEY, mode);
}

export function loadMerchTypeMode() {
  return loadTypeMode(MERCH_TYPE_STORAGE_KEY, ['large', 'easy'], 'large');
}

export function saveMerchTypeMode(mode) {
  saveTypeMode(MERCH_TYPE_STORAGE_KEY, mode);
}
