import Taro from "@tarojs/taro";

import { ref, type ComputedRef, type Ref } from "vue";

import type {
  MemberUnsettledAccountGroup,
  StoreAccount,
} from "../../services/api";

import { toastError, toastSuccess } from "../../shared/feedback";
import { formatMoney, formatQuantity } from "../../shared/format";

import { createBillCanvas, type BillCanvasNode } from "./bill-canvas";

import {
  accountAmount,
  formatBillDate,
  formatBillTime,
  itemAmount,
} from "./bill-format";

export function useBillShare(deps: {
  member: Ref<MemberUnsettledAccountGroup | null>;
  accounts: ComputedRef<StoreAccount[]>;
  totalAmount: ComputedRef<number>;
  totalItemCount: ComputedRef<number>;
}) {
  const { member, accounts, totalAmount, totalItemCount } = deps;

  const sharing = ref(false);

  // ==========================================
  // Canvas：生成客户账单
  // ==========================================

  async function shareBills() {
    if (!member.value || !accounts.value.length || sharing.value) {
      return;
    }

    sharing.value = true;

    try {
      // 等待页面渲染
      await new Promise<void>((resolve) => {
        Taro.nextTick(resolve);
      });

      await new Promise<void>((resolve) => {
        setTimeout(resolve, 120);
      });

      // ======================================
      // 获取 Canvas
      // ======================================

      const query = Taro.createSelectorQuery();

      const canvasInfo = await new Promise<{ node: BillCanvasNode }>((resolve, reject) => {
        query
          .select("#billShareCanvas")
          .fields({
            node: true,
            size: true,
          })
          .exec((result: Array<{ node?: BillCanvasNode } | null | undefined>) => {
            const info = result?.[0];

            if (!info?.node) {
              reject(new Error("账单图片生成失败"));

              return;
            }

            resolve(info);
          });
      });

      const canvas = canvasInfo.node;

      // ======================================
      // Canvas 尺寸
      // ======================================

      const width = 750;

      const headerHeight = 390;

      const billHeaderHeight = 170;

      const productHeight = 90;

      const billFooterHeight = 72;

      const billGap = 24;

      const summaryHeight = 245;

      let height = headerHeight;

      accounts.value.forEach((account) => {
        const itemCount = Math.max(account.items?.length || 0, 1);

        height +=
          billHeaderHeight +
          itemCount * productHeight +
          billFooterHeight +
          billGap;
      });

      height += summaryHeight;

      const dpr = Number(Taro.getSystemInfoSync().pixelRatio || 2);

      canvas.width = width * dpr;

      canvas.height = height * dpr;

      const ctx = canvas.getContext("2d");

      ctx.scale(dpr, dpr);

      const { drawText, drawLine, drawRoundRect } = createBillCanvas(ctx, {
        textColor: "#17202A",
        lineColor: "#E8EDF2",
        fontFamily: "sans-serif",
        textBaseline: "alphabetic",
      });

      // ======================================
      // 背景
      // ======================================

      ctx.fillStyle = "#F3F5F7";

      ctx.fillRect(0, 0, width, height);

      // ======================================
      // 顶部账单
      // ======================================

      drawRoundRect(32, 32, width - 64, 326, 20, "#FFFFFF");

      // 顶部小标题

      drawText("消费账单", 64, 82, 22, "#7B8798", "bold");

      // 客户名称

      const customerName =
        member.value.name || member.value.phone || `会员 #${member.value.id}`;

      drawText(customerName, 64, 135, 36, "#17202A", "bold");

      // 手机号

      if (member.value.phone) {
        drawText(member.value.phone, 64, 169, 20, "#8A96A8");
      }

      // 金额标签

      drawText("待结账金额", 64, 220, 20, "#7B8798", "bold");

      // 总金额

      drawText(
        `¥ ${formatMoney(totalAmount.value)}`,
        64,
        280,
        52,
        "#C85B16",
        "bold",
      );

      // 消费笔数

      drawText(
        `共 ${accounts.value.length} 笔消费`,
        64,
        320,
        19,
        "#8A96A8",
      );

      // ======================================
      // 账单列表
      // ======================================

      let y = headerHeight;

      accounts.value.forEach((account, accountIndex) => {
        const items = account.items || [];

        const itemCount = Math.max(items.length, 1);

        const billHeight =
          billHeaderHeight + itemCount * productHeight + billFooterHeight;

        // =================================
        // 卡片
        // =================================

        drawRoundRect(32, y, width - 64, billHeight, 18, "#FFFFFF");

        // =================================
        // 日期
        // =================================

        const billDate = account.account_date || account.created_at;

        drawText(
          formatBillDate(billDate),
          64,
          y + 54,
          30,
          "#17202A",
          "bold",
        );

        drawText(
          formatBillTime(billDate),
          64,
          y + 88,
          21,
          "#287FE5",
          "bold",
        );

        // 编号

        drawText(
          `NO.${String(accountIndex + 1).padStart(2, "0")}`,
          590,
          y + 54,
          18,
          "#A0AAB8",
          "bold",
        );

        // 单笔金额

        drawText(
          `¥ ${formatMoney(accountAmount(account))}`,
          490,
          y + 99,
          25,
          "#C85B16",
          "bold",
        );

        // =================================
        // 分割线
        // =================================

        drawLine(64, y + 124, 686, y + 124);

        // =================================
        // 商品
        // =================================

        let productY = y + 169;

        if (!items.length) {
          drawText("暂无商品明细", 64, productY, 19, "#8A96A8");
        } else {
          items.forEach((item, itemIndex) => {
            const productName =
              item.product_name || `商品 #${item.product_id || "-"}`;

            const quantity = `${formatQuantity(item.quantity)} ${
              item.unit || "项"
            }`;

            // 商品名称

            drawText(productName, 64, productY, 21, "#17202A", "bold");

            // 数量 / 规格

            let productDesc = quantity;

            if (item.spec) {
              productDesc += ` · ${item.spec}`;
            }

            drawText(productDesc, 64, productY + 30, 18, "#7B8798");

            // 商品金额

            drawText(
              `¥ ${formatMoney(itemAmount(item))}`,
              560,
              productY + 7,
              20,
              "#273342",
              "bold",
            );

            productY += productHeight;

            // 商品分割线

            if (itemIndex < items.length - 1) {
              drawLine(64, productY - 25, 686, productY - 25, "#F0F2F5");
            }
          });
        }

        // =================================
        // 底部
        // =================================

        const footerY = y + billHeight - billFooterHeight;

        drawLine(64, footerY, 686, footerY);

        drawText(
          `共 ${items.length} 项商品`,
          64,
          footerY + 45,
          18,
          "#8A96A8",
        );

        drawText("未结账", 620, footerY + 45, 18, "#C85B16", "bold");

        y += billHeight + billGap;
      });

      // ======================================
      // 底部总计
      // ======================================

      drawRoundRect(32, y, width - 64, 220, 20, "#17202A");

      drawText("全部未结账单", 64, y + 55, 21, "#AEB8C5", "bold");

      drawText(
        `¥ ${formatMoney(totalAmount.value)}`,
        64,
        y + 118,
        48,
        "#FFFFFF",
        "bold",
      );

      drawText(
        `共 ${accounts.value.length} 笔消费 · ${totalItemCount.value} 项商品`,
        64,
        y + 168,
        18,
        "#AEB8C5",
      );

      // ======================================
      // Canvas 转图片
      // ======================================

      const path = await new Promise<string>((resolve, reject) => {
        Taro.canvasToTempFilePath({
          canvas,

          x: 0,

          y: 0,

          width,

          height,

          destWidth: width * 2,

          destHeight: height * 2,

          success(result: { tempFilePath: string }) {
            resolve(result.tempFilePath);
          },

          fail(error) {
            reject(error);
          },
        } as unknown as Parameters<typeof Taro.canvasToTempFilePath>[0]);
      });

      // ======================================
      // 保存到相册
      // ======================================

      await Taro.saveImageToPhotosAlbum({
        filePath: path,
      });

      toastSuccess("账单已生成");
    } catch (error) {
      const message = String((error as { errMsg?: unknown })?.errMsg || "");

      // ======================================
      // 相册权限
      // ======================================

      if (message.includes("auth deny") || message.includes("authorize")) {
        Taro.showModal({
          title: "需要相册权限",

          content: "请允许保存账单图片到手机相册",

          confirmText: "去设置",

          success(result) {
            if (result.confirm) {
              Taro.openSetting();
            }
          },
        });
      } else {
        toastError(error, "账单生成失败");
      }
    } finally {
      sharing.value = false;
    }
  }

  return { sharing, shareBills };
}
