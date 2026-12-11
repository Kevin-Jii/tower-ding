import { computed, ref, type ComputedRef } from "vue";

import type { B2BPrice } from "../../services/api";

import { moneyInputValue } from "../../shared/format";
import type { ValueChangeEvent } from "../../shared/ui";

export interface SupplyOrderLine {
  price_id: number;
  quantity: string;
}

function newOrderLine(): SupplyOrderLine {
  return {
    price_id: 0,
    quantity: "1",
  };
}

/**
 * 供货单商品明细行：增删、选价、数量与合计。
 */
export function useSupplyOrderLines(deps: {
  selectedLinePrice: (line: SupplyOrderLine) => B2BPrice | undefined;
  priceOptions: ComputedRef<Array<{ label: string; value: number }>>;
}) {
  const { selectedLinePrice, priceOptions } = deps;

  const lines = ref<SupplyOrderLine[]>([newOrderLine()]);

  function resetLines() {
    lines.value = [newOrderLine()];
  }

  function addLine() {
    lines.value.push(newOrderLine());
  }

  function removeLine(index: number) {
    if (lines.value.length <= 1) {
      return;
    }

    lines.value.splice(index, 1);
  }

  /**
   * Picker index → price_id
   */
  function onLinePriceChange(lineIdx: number, event: ValueChangeEvent<number>) {
    const index = Number(event?.detail?.value ?? 0);

    const line = lines.value[lineIdx];

    if (!line) {
      return;
    }

    const option = priceOptions.value[index];

    if (!option) {
      line.price_id = 0;
      return;
    }

    line.price_id = Number(option.value);
  }

  function onLineQtyInput(lineIdx: number, event: ValueChangeEvent) {
    const line = lines.value[lineIdx];

    if (!line) {
      return;
    }

    line.quantity = moneyInputValue(event);
  }

  const orderTotalAmount = computed(() => {
    return lines.value.reduce((sum, line) => {
      const price = selectedLinePrice(line);

      const unitPrice = Number(price?.supply_price || 0);

      const quantity = Number(line.quantity || 0);

      return sum + unitPrice * quantity;
    }, 0);
  });

  return {
    lines,
    resetLines,
    addLine,
    removeLine,
    onLinePriceChange,
    onLineQtyInput,
    orderTotalAmount,
  };
}
