import type { LucideIconName } from "../../utils/lucide-icons";

export type HomeAction = {
  title: string;
  icon: LucideIconName;
  tone: string;
  color: string;
  url: string;
};

export type HomeTodo = {
  text: string;
  icon: LucideIconName;
  tone: string;
  color: string;
  url: string;
};

export const quickActions: HomeAction[] = [
  {
    title: "会员存酒",
    icon: "bottle-wine",
    tone: "sky",
    color: "#2f80ed",
    url: "/pages/member-wine/index",
  },
  {
    title: "快速记账",
    icon: "wallet-cards",
    tone: "blue",
    color: "#287fe5",
    url: "/pages/accounting/create?mode=quick",
  },
  {
    title: "库存查询",
    icon: "package-search",
    tone: "violet",
    color: "#6b5cff",
    url: "/pages/inventory/stock-list",
  },
  {
    title: "入库出库",
    icon: "arrow-down-up",
    tone: "cyan",
    color: "#2f80ed",
    url: "/pages/inventory/form",
  },
];

export const businessActions: HomeAction[] = [
  {
    title: "会员管理",
    icon: "users-round",
    tone: "indigo",
    color: "#3f7df4",
    url: "/pages/member/index",
  },
  {
    title: "B2B供货",
    icon: "warehouse",
    tone: "green",
    color: "#35a853",
    url: "/pages/b2b/supply-orders",
  },
  {
    title: "门店返厂",
    icon: "shopping-bag",
    tone: "orange",
    color: "#ff8b2c",
    url: "/pages/store-return/index",
  },
  {
    title: "报损自用",
    icon: "wallet",
    tone: "purple",
    color: "#7c5ce8",
    url: "/pages/inventory-loss/index",
  },
  {
    title: "入库记录",
    icon: "file-text",
    tone: "sky",
    color: "#2f80ed",
    url: "/pages/inventory/orders?type=in",
  },
  {
    title: "出库记录",
    icon: "receipt-text",
    tone: "purple",
    color: "#7c5ce8",
    url: "/pages/inventory/orders?type=out",
  },
  {
    title: "门店支出",
    icon: "wallet",
    tone: "blue",
    color: "#287fe5",
    url: "/pages/store-expense/index",
  },
  {
    title: "补记账单",
    icon: "receipt-text",
    tone: "purple",
    color: "#7c5ce8",
    url: "/pages/accounting/create?mode=supplement",
  },
  {
    title: "库存盘点",
    icon: "package-search",
    tone: "violet",
    color: "#6b5cff",
    url: "/pages/inventory/index",
  },
];
