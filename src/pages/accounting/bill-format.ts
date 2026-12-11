import type { StoreAccount } from "../../services/api";
import { formatDateTime as formatDateTimeBase } from "../../shared/format";

// ==========================================
// 金额
// ==========================================

export function accountAmount(account: StoreAccount) {
  return Number(
    account.gross_total_amount ??
      account.total_amount ??
      account.amount ??
      0,
  );
}

export function itemAmount(item: NonNullable<StoreAccount["items"]>[number]) {
  const amount = Number(item.amount);

  if (Number.isFinite(amount) && amount !== 0) {
    return amount;
  }

  return Number(item.price || 0) * Number(item.quantity || 0);
}

// ==========================================
// 账单标题
// ==========================================

export function getBillTitle(account: StoreAccount) {
  if (account.title) {
    return account.title;
  }

  if (account.account_no) {
    return `消费账单 · ${account.account_no}`;
  }

  return `消费账单 #${account.id}`;
}

// ==========================================
// 日期
// ==========================================

export function parseBillDate(value: unknown) {
  if (!value) {
    return null;
  }

  const text = String(value).trim();

  // Date-only and timezone-less API values represent local store time.
  const localParts = text.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:[T\s](\d{2}):(\d{2})(?::(\d{2}))?)?$/,
  );
  if (localParts) {
    return new Date(
      Number(localParts[1]),
      Number(localParts[2]) - 1,
      Number(localParts[3]),
      Number(localParts[4] || 0),
      Number(localParts[5] || 0),
      Number(localParts[6] || 0),
    );
  }

  let date = new Date(text);

  if (Number.isNaN(date.getTime())) {
    date = new Date(text.replace(/-/g, "/"));
  }

  if (Number.isNaN(date.getTime())) {
    return null;
  }

  return date;
}

export function formatBillDate(value: unknown) {
  const date = parseBillDate(value);

  if (!date) {
    return "-";
  }

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  return `${month}.${day}`;
}

export function formatBillTime(value: unknown) {
  const date = parseBillDate(value);

  if (!date) {
    return "";
  }

  const hour = String(date.getHours()).padStart(2, "0");

  const minute = String(date.getMinutes()).padStart(2, "0");

  return `${hour}:${minute}`;
}

export function formatFullBillDate(value: unknown) {
  const date = parseBillDate(value);

  if (!date) {
    return "";
  }

  const year = date.getFullYear();

  const month = String(date.getMonth() + 1).padStart(2, "0");

  const day = String(date.getDate()).padStart(2, "0");

  const hour = String(date.getHours()).padStart(2, "0");

  const minute = String(date.getMinutes()).padStart(2, "0");

  return `${year}.${month}.${day} ${hour}:${minute}`;
}

// 保留原页面使用
export function formatDateTimeSafe(value: unknown) {
  if (!value) {
    return "-";
  }

  return formatDateTimeBase(value as string | number | Date);
}
