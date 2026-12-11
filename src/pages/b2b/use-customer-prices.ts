import { computed, ref, type ComputedRef } from "vue";

import type { B2BCustomer, B2BPrice } from "../../services/api";

import { formatMoney } from "../../shared/format";

import type { SupplyOrderLine } from "./use-supply-order-lines";

/**
 * 当前客户可用的供货价：匹配、排序与 Picker 选项。
 *
 * 价格匹配优先级：
 * 1. 客户专属价格
 * 2. 客户价格等级
 * 3. 默认价格
 */
export function useCustomerPrices(deps: {
  selectedCustomer: ComputedRef<B2BCustomer | null>;
}) {
  const { selectedCustomer } = deps;

  const prices = ref<B2BPrice[]>([]);

  function priceMatchesCustomer(price: B2BPrice, customer: B2BCustomer) {
    const currentCustomerId = Number(customer.id || 0);

    const priceCustomerId = Number(price.customer_id || 0);

    const customerLevel = String(customer.price_level || "").trim();

    const priceLevel = String(price.price_level || "").trim();

    // 客户专属价格
    if (priceCustomerId > 0) {
      return priceCustomerId === currentCustomerId;
    }

    // 客户有价格等级
    if (customerLevel) {
      return priceLevel === customerLevel;
    }

    // 客户没有价格等级
    // 只使用默认价格
    return !priceLevel;
  }

  /**
   * 当前客户可使用的全部价格
   */
  const customerPrices = computed(() => {
    const customer = selectedCustomer.value;

    if (!customer) {
      return [];
    }

    return prices.value.filter((price) =>
      priceMatchesCustomer(price, customer),
    );
  });

  /**
   * Picker 使用的价格列表
   */
  const priceOptions = computed(() => {
    return [...customerPrices.value].sort(comparePrices).map((price) => ({
      label: `${getProductName(price)} / ${getUnitName(
        price,
      )} / ¥${formatMoney(price.supply_price)}`,

      value: Number(price.id),
    }));
  });

  function comparePrices(a: B2BPrice, b: B2BPrice) {
    const categorySort = compareSort(getPriceCategorySort(a), getPriceCategorySort(b));
    if (categorySort) {
      return categorySort;
    }

    const categoryId = Number(a.product?.category_id || 0) - Number(b.product?.category_id || 0);
    if (categoryId) {
      return categoryId;
    }

    const name = getProductName(a).localeCompare(getProductName(b), "zh-Hans");
    if (name) {
      return name;
    }

    return Number(a.id || 0) - Number(b.id || 0);
  }

  function getPriceCategorySort(price: B2BPrice) {
    const sort = Number(price.product?.category?.sort);
    return Number.isFinite(sort) ? sort : null;
  }

  // 无排序值的分类排最后（与记账选品的 compareSort 语义不同，不要合并）
  function compareSort(a: number | null, b: number | null) {
    const leftValid = a != null;
    const rightValid = b != null;
    if (!leftValid && !rightValid) return 0;
    if (!leftValid) return 1;
    if (!rightValid) return -1;
    return a - b;
  }

  function getProductName(price: B2BPrice) {
    return (
      price.product?.name ||
      price.product?.product_name ||
      `商品 #${price.product_id}`
    );
  }

  function getUnitName(price: B2BPrice) {
    return price.unit_name || price.unit_spec?.unit_name || "-";
  }

  /**
   * 根据 price_id 找到真实价格
   */
  function selectedLinePrice(line: SupplyOrderLine) {
    const priceId = Number(line.price_id || 0);

    if (!priceId) {
      return undefined;
    }

    return customerPrices.value.find((price) => Number(price.id) === priceId);
  }

  /**
   * price_id → Picker index
   *
   * 注意：
   * price_id 是数据库 ID
   * Picker value 是数组下标
   */
  function linePriceIndex(line: SupplyOrderLine) {
    const priceId = Number(line.price_id || 0);

    const index = priceOptions.value.findIndex(
      (item) => Number(item.value) === priceId,
    );

    return index >= 0 ? index : 0;
  }

  /**
   * 获取 Picker 显示文本
   */
  function linePriceLabel(line: SupplyOrderLine) {
    const price = selectedLinePrice(line);

    if (!price) {
      return "请选择供货价";
    }

    const option = priceOptions.value.find(
      (item) => Number(item.value) === Number(price.id),
    );

    return option?.label || "请选择供货价";
  }

  return {
    prices,
    customerPrices,
    priceOptions,
    selectedLinePrice,
    linePriceIndex,
    linePriceLabel,
  };
}
